//! CSS `scale` / `transform: scale()` (port.md 2.4 "scale"). A scale changes what is painted, not
//! layout: the box keeps its unscaled size in the flow and is drawn scaled around its centre
//! (`transform-origin: 50% 50%`). Blink lays the subtree out unscaled and pixel-snaps it (a 13.75px
//! box becomes 14px, measured on scale-pill-094), then draws every snapped rect through the transform,
//! unsnapped and antialiased by area (a 96px pill at .94 is 90.24px wide, its edges at fractions of a
//! pixel), with radii, shadows and text scaled too.
//!
//! GPUI has no transforms for elements, so the scaled box is a tree of `Node`s that this module paints
//! itself:
//! - layout: the tree is laid out unscaled as ordinary GPUI divs (taffy's whole-pixel rounding there
//!   stands in for Blink's snapping); an absolute canvas in each node records its laid-out bounds; the
//!   divs themselves are never painted;
//! - paint: each node at `c + (bounds − c) × s` (c = the centre of the scaled box's own bounds), in f32,
//!   with no second layout pass, so nested offsets are not rounded again.
//! - straight edges: a GPUI quad without radii or borders takes the shader's fast path and paints a
//!   pixel fully when its centre is inside (gpui-0.2.2 src/platform/windows/shaders.hlsl:528-535
//!   `quad_fragment`); its SDF path (any radius) antialiases only pixels whose centre is inside, since the
//!   quad's own bounds are what is rasterized (shaders.hlsl:94-97 `to_device_position`). So an unrounded
//!   fill is drawn as up to 9 pixel-aligned quads (interior, edge strips, corner pixels) whose alpha is
//!   the pixel's covered area: what Skia draws for an axis-aligned rect;
//! - rounded fills go to the SDF path as GPUI draws any rounded box (port.md 4, edge tolerance);
//! - shadows: `css::shadow`'s bakes at the scaled geometry (offset, blur, spread × s);
//! - text: laid out unscaled by `css::text` (Blink's width and line box), its glyphs drawn at the scaled
//!   font size from the scaled pen positions and baseline.
//! `opacity` (clamped to [0, 1] as CSS does) multiplies every painted colour.
//! Children are not clipped (no scaled box the app has overflows its parent).
//!
//! A box with `opacity` below 1, or marked `composited` (its scale or opacity is animated), is
//! painted as one layer instead (`paint_layer`): its pieces rasterized on the CPU as Skia draws them,
//! composited src-over in 8 bits, resampled bilinearly at the layer's screen offset when composited,
//! faded as a group and painted as one image (measured on scale-pill-in and scale-pill-pop,
//! parity/plan.md "Phase 4 fixes").

use super::rounded::{clamp, corners, mask_at, Radii};
use super::shadow::{self, Shadow};
use super::text::{self as css_text, Style};
use gpui::{
    canvas, div, fill, point, prelude::*, px, quad, size, AnyElement, App, Bounds, Div, Element, ElementId,
    GlobalElementId, Hsla, InspectorElementId, IntoElement, LayoutId, Pixels, RenderImage, Rgba, SharedString, Window,
};
use std::{cell::Cell, rc::Rc, sync::Arc};

/// What a node paints.
enum Paint {
    Box { bg: Option<Rgba>, radii: Radii, shadows: Vec<Shadow> },
    Text { text: SharedString, style: Style },
}

/// One box or line of text in a scaled subtree: `layout` carries its layout style (size, padding,
/// flex, gap; no colours), the rest is what it paints.
pub struct Node {
    layout: Div,
    paint: Paint,
    children: Vec<Node>,
}

/// A box laid out by `layout`.
pub fn node(layout: Div) -> Node {
    Node { layout, paint: Paint::Box { bg: None, radii: [0.0; 4], shadows: Vec::new() }, children: Vec::new() }
}

/// One line of text (`white-space: nowrap`) set with `style` (`css::text`); `layout` places it.
pub fn text(layout: Div, text: impl Into<SharedString>, style: Style) -> Node {
    Node { layout, paint: Paint::Text { text: text.into(), style }, children: Vec::new() }
}

impl Node {
    pub fn bg(mut self, c: Rgba) -> Self {
        if let Paint::Box { bg, .. } = &mut self.paint {
            *bg = Some(c);
        }
        self
    }
    /// `border-radius` (CSS order; `rounded::clamp` applies).
    pub fn radii(mut self, r: Radii) -> Self {
        if let Paint::Box { radii, .. } = &mut self.paint {
            *radii = r;
        }
        self
    }
    /// `box-shadow` layers, outer and inset.
    pub fn shadows(mut self, s: &[Shadow]) -> Self {
        if let Paint::Box { shadows, .. } = &mut self.paint {
            *shadows = s.to_vec();
        }
        self
    }
    pub fn child(mut self, c: Node) -> Self {
        self.children.push(c);
        self
    }
}

/// `root` drawn at scale `s` around its centre, with `opacity`. Layout is the unscaled root's.
pub fn scale(s: f32, opacity: f32, root: Node) -> Scale {
    let mut nodes = Vec::new();
    let main = build(root, &mut nodes);
    // CSS clamps opacity to [0, 1] (a springy keyframe overshoots it)
    Scale { s, opacity: opacity.clamp(0.0, 1.0), main, nodes, composited: false }
}

/// The node's unscaled layout element (with a bounds-recording canvas), its paint list entries in
/// paint order (a parent before its children).
fn build(n: Node, out: &mut Vec<(Paint, Rc<Cell<Option<Bounds<Pixels>>>>)>) -> AnyElement {
    let at = Rc::new(Cell::new(None));
    let rec = at.clone();
    let probe = canvas(move |b, _, _| rec.set(Some(b)), |_, _, _, _| {}).absolute().top_0().left_0().size_full();
    let mut el = n.layout;
    if let Paint::Text { text, style } = &n.paint {
        el = el.child(css_text::text(text.clone(), style.clone()));
    }
    out.push((n.paint, at));
    for c in n.children {
        el = el.child(build(c, out));
    }
    el.child(probe).into_any_element()
}

pub struct Scale {
    s: f32,
    opacity: f32,
    /// The unscaled tree: laid out and prepainted (its canvases record the bounds), never painted.
    main: AnyElement,
    nodes: Vec<(Paint, Rc<Cell<Option<Bounds<Pixels>>>>)>,
    composited: bool,
}

impl Scale {
    /// The scale or opacity is driven by a running CSS animation or transition (`css::keyframes`
    /// `active`, `Tween::active`): Chromium composites the box then (see `paint_layer`).
    pub fn composited(mut self, yes: bool) -> Self {
        self.composited = yes;
        self
    }
}

impl IntoElement for Scale {
    type Element = Self;
    fn into_element(self) -> Self {
        self
    }
}

impl Element for Scale {
    type RequestLayoutState = ();
    type PrepaintState = ();

    fn id(&self) -> Option<ElementId> {
        None
    }
    fn source_location(&self) -> Option<&'static std::panic::Location<'static>> {
        None
    }
    fn request_layout(&mut self, _: Option<&GlobalElementId>, _: Option<&InspectorElementId>, window: &mut Window, cx: &mut App) -> (LayoutId, ()) {
        (self.main.request_layout(window, cx), ())
    }

    fn prepaint(&mut self, _: Option<&GlobalElementId>, _: Option<&InspectorElementId>, _: Bounds<Pixels>, _: &mut (), window: &mut Window, cx: &mut App) {
        self.main.prepaint(window, cx);
    }

    fn paint(&mut self, _: Option<&GlobalElementId>, _: Option<&InspectorElementId>, bounds: Bounds<Pixels>, _: &mut (), _: &mut (), window: &mut Window, _: &mut App) {
        if self.composited || self.opacity < 1.0 {
            return self.paint_layer(bounds, window);
        }
        let (s, o) = (self.s, self.opacity);
        // transform-origin 50% 50%
        let c = point(f32::from(bounds.origin.x) + f32::from(bounds.size.width) / 2.0, f32::from(bounds.origin.y) + f32::from(bounds.size.height) / 2.0);
        let map = |b: Bounds<Pixels>| Bounds {
            origin: point(px(c.x + (f32::from(b.origin.x) - c.x) * s), px(c.y + (f32::from(b.origin.y) - c.y) * s)),
            size: size(px(f32::from(b.size.width) * s), px(f32::from(b.size.height) * s)),
        };
        let fade = |c: Rgba| Rgba { a: c.a * o, ..c };
        for (p, at) in &self.nodes {
            let Some(b) = at.get() else { continue };
            let sb = map(b);
            match p {
                Paint::Box { bg, radii, shadows } => {
                    let r = clamp(radii.map(|v| v * s), f32::from(sb.size.width), f32::from(sb.size.height));
                    let scaled: Vec<Shadow> = shadows
                        .iter()
                        .map(|sh| Shadow { x: sh.x * s, y: sh.y * s, blur: sh.blur * s, spread: sh.spread * s, color: fade(sh.color), ..*sh })
                        .collect();
                    // CSS paint order: outer shadows, background, inset shadows
                    shadow::paint(false, sb, r, &scaled, window);
                    if let Some(bg) = bg {
                        if r.iter().all(|v| *v == 0.0) {
                            area_rect(sb, fade(*bg), window);
                        } else {
                            window.paint_quad(quad(sb, corners(r), Hsla::from(fade(*bg)), px(0.0), gpui::transparent_black(), Default::default()));
                        }
                    }
                    shadow::paint(true, sb, r, &scaled, window);
                }
                Paint::Text { text, style } => {
                    let line = css_text::shape(text, style, window);
                    let color = Hsla { a: style.color.a * o, ..style.color };
                    line.paint(sb.origin, line.line_box(style.line_height), s, color, window);
                }
            }
        }
    }
}

/// Premultiplied RGBA pixels (0..1) on [x, x + w) × [y, y + h) of a device-px grid.
pub(super) struct Piece {
    pub x: i32,
    pub y: i32,
    pub w: usize,
    pub h: usize,
    pub px: Vec<[f32; 4]>,
}

impl Piece {
    /// `c` × each pixel's coverage.
    fn fill((x, y, w, h, cov): (i32, i32, usize, usize, Vec<f32>), c: Rgba) -> Piece {
        let px = cov
            .iter()
            .map(|v| {
                let a = c.a * v;
                [c.r * a, c.g * a, c.b * a, a]
            })
            .collect();
        Piece { x, y, w, h, px }
    }
}

/// An unrounded rect at (x, y, w, h) of the grid: each pixel's covered area (Skia's AA rect).
fn rect_cover(x: f32, y: f32, w: f32, h: f32) -> (i32, i32, usize, usize, Vec<f32>) {
    let (gx, gy) = (x.floor() as i32, y.floor() as i32);
    let (cw, ch) = (((x + w).ceil() as i32 - gx).max(0) as usize, ((y + h).ceil() as i32 - gy).max(0) as usize);
    let span = |p: i32, a: f32, b: f32| ((p as f32 + 1.0).min(b) - (p as f32).max(a)).clamp(0.0, 1.0);
    let mut out = Vec::with_capacity(cw * ch);
    for j in 0..ch {
        for i in 0..cw {
            out.push(span(gx + i as i32, x, x + w) * span(gy + j as i32, y, y + h));
        }
    }
    (gx, gy, cw, ch, out)
}

impl Scale {
    /// The scaled box as one layer (measured on scale-pill-in and scale-pill-pop, parity/plan.md
    /// "Phase 4 fixes"). CSS `opacity` below 1 fades the box's painted group as one (a saveLayer), and
    /// a box whose scale or opacity is animated is a composited layer: Chromium (cc, software
    /// compositor) rasterizes it at the frame's scale on its own pixel grid (the layer's origin on a
    /// whole pixel of it, the content at `(p − origin) × s`), in 8 bits, and draws that bitmap at the
    /// layer's fractional screen offset with bilinear filtering, × the opacity.
    /// So the pieces are rasterized here on the CPU as Skia draws them (rounded fills with
    /// `rounded::mask_at`'s path coverage, unrounded fills by area, shadows as `css::shadow` bakes
    /// them, text through `css::text`'s glyph coverage), composited src-over, resampled when
    /// composited, faded, and painted as one image.
    fn paint_layer(&self, bounds: Bounds<Pixels>, window: &mut Window) {
        let (s, o, sf) = (self.s, self.opacity, window.scale_factor());
        let (lx, ly) = (f32::from(bounds.origin.x) * sf, f32::from(bounds.origin.y) * sf);
        let (cx, cy) = (f32::from(bounds.size.width) * sf / 2.0, f32::from(bounds.size.height) * sf / 2.0);
        // screen = layer origin + c (1 − s) + content (transform-origin 50% 50%)
        let (tx, ty) = (lx + cx * (1.0 - s), ly + cy * (1.0 - s));
        // a saveLayer draws on the screen's grid, a composited layer on its own
        let (ox, oy) = if self.composited { (0.0, 0.0) } else { (tx, ty) };
        let mut pieces = Vec::new();
        for (p, at) in &self.nodes {
            let Some(b) = at.get() else { continue };
            let x = (f32::from(b.origin.x) * sf - lx) * s + ox;
            let y = (f32::from(b.origin.y) * sf - ly) * s + oy;
            let (w, h) = (f32::from(b.size.width) * sf * s, f32::from(b.size.height) * sf * s);
            match p {
                Paint::Box { bg, radii, shadows } => {
                    let r = clamp(radii.map(|v| v * sf * s), w, h);
                    let k = sf * s;
                    let scaled: Vec<Shadow> =
                        shadows.iter().map(|sh| Shadow { x: sh.x * k, y: sh.y * k, blur: sh.blur * k, spread: sh.spread * k, ..*sh }).collect();
                    let rb = Bounds { origin: point(x, y), size: size(w, h) };
                    // CSS paint order: outer shadows, background, inset shadows
                    if let Some((x, y, w, h, px)) = shadow::premul(false, rb, r, &scaled) {
                        pieces.push(Piece { x, y, w, h, px });
                    }
                    if let Some(c) = bg {
                        let cov = if r.iter().all(|v| *v == 0.0) { rect_cover(x, y, w, h) } else { mask_at(x, y, w, h, r) };
                        pieces.push(Piece::fill(cov, *c));
                    }
                    if let Some((x, y, w, h, px)) = shadow::premul(true, rb, r, &scaled) {
                        pieces.push(Piece { x, y, w, h, px });
                    }
                }
                Paint::Text { text, style } => {
                    let line = css_text::shape(text, style, window);
                    let origin = point(px(x / sf), px(y / sf));
                    pieces.extend(line.premul(origin, line.line_box(style.line_height), s, style.color, window));
                }
            }
        }
        if pieces.is_empty() {
            return;
        }
        // the layer's bitmap: the pieces src-over in paint order, stored in 8 bits
        let x0 = pieces.iter().map(|p| p.x).min().unwrap_or(0);
        let y0 = pieces.iter().map(|p| p.y).min().unwrap_or(0);
        let x1 = pieces.iter().map(|p| p.x + p.w as i32).max().unwrap_or(0);
        let y1 = pieces.iter().map(|p| p.y + p.h as i32).max().unwrap_or(0);
        let (w, h) = ((x1 - x0) as usize, (y1 - y0) as usize);
        let mut acc = vec![[0.0f32; 4]; w * h];
        for p in &pieces {
            for j in 0..p.h {
                let row = (p.y - y0) as usize + j;
                for i in 0..p.w {
                    let src = p.px[j * p.w + i];
                    let d = &mut acc[row * w + (p.x - x0) as usize + i];
                    for k in 0..4 {
                        d[k] = src[k] + d[k] * (1.0 - src[3]);
                    }
                }
            }
        }
        for d in acc.iter_mut() {
            for v in d.iter_mut() {
                *v = (*v * 255.0).round().clamp(0.0, 255.0) / 255.0;
            }
        }
        let (gx, gy, gw, gh, out) = if self.composited {
            // the bitmap's pixel (i, j) has its centre at (t + x0 + i + ½, ..) on screen; bilinear
            let (fx, fy) = (tx + x0 as f32, ty + y0 as f32);
            let (gx, gy) = (fx.floor() as i32, fy.floor() as i32);
            let (gw, gh) = (w + 2, h + 2);
            let at = |i: i32, j: i32| if i >= 0 && j >= 0 && (i as usize) < w && (j as usize) < h { acc[j as usize * w + i as usize] } else { [0.0; 4] };
            let mut out = vec![[0.0f32; 4]; gw * gh];
            for j in 0..gh {
                for i in 0..gw {
                    let (u, v) = ((gx + i as i32) as f32 - fx, (gy + j as i32) as f32 - fy);
                    let (iu, iv) = (u.floor() as i32, v.floor() as i32);
                    let (a, b) = (u - iu as f32, v - iv as f32);
                    let (p00, p10, p01, p11) = (at(iu, iv), at(iu + 1, iv), at(iu, iv + 1), at(iu + 1, iv + 1));
                    for k in 0..4 {
                        out[j * gw + i][k] = (p00[k] * (1.0 - a) + p10[k] * a) * (1.0 - b) + (p01[k] * (1.0 - a) + p11[k] * a) * b;
                    }
                }
            }
            (gx, gy, gw, gh, out)
        } else {
            (x0, y0, w, h, acc)
        };
        let mut bgra = Vec::with_capacity(gw * gh * 4);
        for p in &out {
            let a = (p[3] * o * 255.0).round().clamp(0.0, 255.0);
            let un = |v: f32| if a > 0.0 { (v * o * 255.0 / a * 255.0).round().clamp(0.0, 255.0) as u8 } else { 0 };
            bgra.extend_from_slice(&[un(p[2]), un(p[1]), un(p[0]), a as u8]);
        }
        let img = image::RgbaImage::from_raw(gw as u32, gh as u32, bgra).expect("layer size");
        let at = Bounds { origin: point(px(gx as f32 / sf), px(gy as f32 / sf)), size: size(px(gw as f32 / sf), px(gh as f32 / sf)) };
        let _ = window.paint_image(at, Default::default(), Arc::new(RenderImage::new(vec![image::Frame::new(img)])), 0, false);
    }
}

/// [start, end) device-pixel spans of [a, b) with the covered fraction of each.
fn spans(a: f32, b: f32) -> Vec<(f32, f32, f32)> {
    let (fa, fb) = (a.floor(), b.floor());
    if b <= a {
        return Vec::new();
    }
    if fa == fb {
        return vec![(fa, fa + 1.0, b - a)];
    }
    let mut v = Vec::with_capacity(3);
    if a > fa {
        v.push((fa, fa + 1.0, fa + 1.0 - a));
    }
    if a.ceil() < fb {
        v.push((a.ceil(), fb, 1.0));
    }
    if b > fb {
        v.push((fb, fb + 1.0, b - fb));
    }
    v
}

/// An unrounded fill at `b` (window px) with each pixel's alpha × its covered area.
fn area_rect(b: Bounds<Pixels>, c: Rgba, window: &mut Window) {
    let sf = window.scale_factor();
    let x0 = f32::from(b.origin.x) * sf;
    let y0 = f32::from(b.origin.y) * sf;
    let xs = spans(x0, x0 + f32::from(b.size.width) * sf);
    let ys = spans(y0, y0 + f32::from(b.size.height) * sf);
    for &(ya, yb, cy) in &ys {
        for &(xa, xb, cx) in &xs {
            let r = Bounds { origin: point(px(xa / sf), px(ya / sf)), size: size(px((xb - xa) / sf), px((yb - ya) / sf)) };
            window.paint_quad(fill(r, Hsla::from(Rgba { a: c.a * cx * cy, ..c })));
        }
    }
}

#[cfg(test)]
mod tests {
    use super::spans;

    #[test]
    fn pixel_spans() {
        // the 0.94 stand-in's rows: 24.42 .. 37.58 (a 14px box at y 24 around centre 31)
        assert_eq!(spans(24.42, 37.58).len(), 3);
        let s = spans(24.42, 37.58);
        assert!((s[0].2 - 0.58).abs() < 1e-4 && s[1] == (25.0, 37.0, 1.0) && (s[2].2 - 0.58).abs() < 1e-4);
        assert_eq!(spans(3.0, 5.0), vec![(3.0, 5.0, 1.0)]);
        assert!((spans(3.2, 3.7)[0].2 - 0.5).abs() < 1e-4);
    }
}
