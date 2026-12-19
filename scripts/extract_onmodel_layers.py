"""
SOLANO Women On-Model Anatomical Seam Extractor (v4 — High-Waist Seamless & Clean Hem-Over-Shoe)
- Eliminates black bike-shorts gap between cropped tops (Baby Tee / Cropped Hoodie) and bottoms
  by extending each bottom's top waistband texture cleanly into a true high-waist (y=43.0%..49.0%)
  clamped strictly to the model's torso waist contour, and stripping black bike shorts from cropped tops.
- Eliminates white sock flecks on shoes emerging beneath baggy pant hems.
"""

from collections import deque
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter

ROOT = Path(r"d:\portofolioProjects\web")
ART = Path(r"C:\Users\LENOVO\.gemini\antigravity\brain\e2e386b0-bddb-4491-8e64-d1b6e0dee9b6")
TRYON_DIR = ROOT / "public" / "images" / "tryon"
LAYERS_DIR = TRYON_DIR / "layers" / "female"
PRODUCTS_DIR = ROOT / "public" / "images" / "products"


def align_size(edited: Image.Image, target_size: tuple[int, int]) -> Image.Image:
    return edited.resize(target_size, Image.Resampling.LANCZOS) if edited.size != target_size else edited


def find_foreground_mask(im: Image.Image, tol: int = 16) -> Image.Image:
    rgb = im.convert("RGB")
    w, h = rgb.size
    px = rgb.load()
    corners = [px[4, 4], px[w - 5, 4], px[4, h - 5], px[w - 5, h - 5]]
    bg_r = sum(c[0] for c in corners) / 4.0
    bg_g = sum(c[1] for c in corners) / 4.0
    bg_b = sum(c[2] for c in corners) / 4.0

    visited = bytearray(w * h)
    bg_mask = bytearray(w * h)
    q = deque()

    def is_bg(x: int, y: int) -> bool:
        r, g, b = px[x, y]
        chroma = max(r, g, b) - min(r, g, b)
        if chroma > 10:
            return False
        d = ((r - bg_r) ** 2 + (g - bg_g) ** 2 + (b - bg_b) ** 2) ** 0.5
        if d < tol:
            return True
        if y > int(h * 0.87):
            lum = (r + g + b) / 3.0
            if chroma <= 8 and lum > 170 and d < tol + 34:
                return True
        return False

    for x in range(w):
        for y in (0, h - 1):
            idx = y * w + x
            if not visited[idx] and is_bg(x, y):
                visited[idx] = 1
                bg_mask[idx] = 1
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            idx = y * w + x
            if not visited[idx] and is_bg(x, y):
                visited[idx] = 1
                bg_mask[idx] = 1
                q.append((x, y))

    while q:
        x, y = q.popleft()
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx]:
                    visited[idx] = 1
                    if is_bg(nx, ny):
                        bg_mask[idx] = 1
                        q.append((nx, ny))

    mask = Image.new("L", (w, h), 255)
    mpx = mask.load()
    for y in range(h):
        row = y * w
        for x in range(w):
            if bg_mask[row + x]:
                mpx[x, y] = 0
    return mask


def keep_largest_component(mask: Image.Image) -> Image.Image:
    w, h = mask.size
    mpx = mask.load()
    visited = bytearray(w * h)
    best: list[tuple[int, int]] = []

    for y in range(h):
        for x in range(w):
            idx = y * w + x
            if not visited[idx] and mpx[x, y] > 128:
                comp: list[tuple[int, int]] = []
                q = deque([(x, y)])
                visited[idx] = 1
                while q:
                    cx, cy = q.popleft()
                    comp.append((cx, cy))
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                        if 0 <= nx < w and 0 <= ny < h:
                            nidx = ny * w + nx
                            if not visited[nidx] and mpx[nx, ny] > 128:
                                visited[nidx] = 1
                                q.append((nx, ny))
                if len(comp) > len(best):
                    best = comp

    out = Image.new("L", (w, h), 0)
    opx = out.load()
    for x, y in best:
        opx[x, y] = 255
    return out


def get_torso_waist_bounds(base_im: Image.Image) -> dict[int, tuple[int, int]]:
    """Measure the exact inner torso (excluding arms) x-bounds at y = 42%..50% on female-base.jpg."""
    rgb = base_im.convert("RGB")
    w, h = rgb.size
    px = rgb.load()
    bounds: dict[int, tuple[int, int]] = {}
    for y in range(int(h * 0.42), int(h * 0.51)):
        # Scan left & right from center (x=w//2) while pixel is dark tank top or bike shorts (not skin/bg)
        cx = w // 2
        left = cx
        while left > int(w * 0.36):
            r, g, b = px[left, y]
            # Stop at skin (warm R > B + 18 and R > 120) or light studio bg (lum > 180)
            if (r - b > 18 and r > 115) or ((r + g + b) / 3 > 165):
                break
            left -= 1
        right = cx
        while right < int(w * 0.64):
            r, g, b = px[right, y]
            if (r - b > 18 and r > 115) or ((r + g + b) / 3 > 165):
                break
            right += 1
        bounds[y] = (left + 1, right - 1)
    return bounds


def extend_bottom_high_waist(layer_rgba: Image.Image, edit_rgb: Image.Image, waist_bounds: dict[int, tuple[int, int]]) -> Image.Image:
    """
    Seamlessly extend the top waistband fabric of a bottom upward from y=49.2% to y=43.2%
    clamped tightly to the model's real torso waist contour so cropped tops meet denim/cargo cleanly!
    """
    w, h = layer_rgba.size
    out = layer_rgba.copy()
    opx = out.load()
    epx = edit_rgb.load()

    y_src_start = int(h * 0.506)
    y_target_top = int(h * 0.428)

    # Measure width at y_src_start for clean proportional horizontal mapping into waist
    src_l, src_r = waist_bounds.get(int(h * 0.498), (int(w * 0.39), int(w * 0.61)))
    src_w = max(1, src_r - src_l)

    for y in range(y_target_top, y_src_start + 3):
        if y not in waist_bounds:
            continue
        wl, wr = waist_bounds[y]
        # Slightly expand 4px outward on hips so bike-shorts edge corners are 100% covered
        wl = max(0, wl - 4)
        wr = min(w - 1, wr + 4)
        ww = max(1, wr - wl)
        offset = y_src_start - y
        src_y = min(h - 1, y_src_start + 8 + min(34, abs(offset)))
        edge_shade = 0.92 if (y - y_target_top) < 3 else 1.0
        for x in range(wl, wr + 1):
            t = (x - wl) / float(ww)
            sx = int(src_l + t * src_w)
            sx = max(0, min(w - 1, sx))
            r, g, b = epx[sx, src_y]
            alpha = 255
            if x == wl or x == wr:
                alpha = 190
            elif (y - y_target_top) < 2:
                alpha = 180
            opx[x, y] = (int(r * edge_shade), int(g * edge_shade), int(b * edge_shade), alpha)

    return out


def extract_zone_layer(
    base_im: Image.Image,
    edited_im: Image.Image,
    category: str,
    waist_bounds: dict[int, tuple[int, int]],
    slug: str = "",
    diff_thresh: int = 12,
) -> Image.Image:
    base_rgb = base_im.convert("RGB")
    edit_rgb = align_size(edited_im.convert("RGB"), base_rgb.size)
    w, h = base_rgb.size

    fg_edit = find_foreground_mask(edit_rgb, tol=16)
    fg_base = find_foreground_mask(base_rgb, tol=16)

    b_px = base_rgb.load()
    e_px = edit_rgb.load()
    fg_e_px = fg_edit.load()
    fg_b_px = fg_base.load()

    corners = [e_px[4, 4], e_px[w - 5, 4], e_px[4, h - 5], e_px[w - 5, h - 5]]
    bg_r = sum(c[0] for c in corners) / 4.0
    bg_g = sum(c[1] for c in corners) / 4.0
    bg_b = sum(c[2] for c in corners) / 4.0

    def is_studio_gray(r: int, g: int, b: int) -> bool:
        chroma = max(r, g, b) - min(r, g, b)
        d = ((r - bg_r) ** 2 + (g - bg_g) ** 2 + (b - bg_b) ** 2) ** 0.5
        return chroma <= 8 and d < 22

    def is_white_sock_zone(r: int, g: int, b: int) -> bool:
        chroma = max(r, g, b) - min(r, g, b)
        lum = (r + g + b) / 3.0
        return chroma <= 15 and lum > 152

    def is_base_black_shorts(r: int, g: int, b: int) -> bool:
        return r < 34 and g < 34 and b < 34

    if category == "tops":
        y_top = int(h * 0.202)
        # Cropped tops stop cleanly above the black bike shorts so high-waist bottoms show seamlessly!
        y_waist = int(h * (0.436 if slug == "sol-top-02" else 0.486))
        y_bot = int(h * (0.452 if slug == "sol-top-02" else 0.595))
    elif category == "bottoms":
        y_top = int(h * 0.484)
        y_waist = int(h * 0.488)
        y_bot = int(h * 0.935)
    else:  # footwear
        y_top = int(h * 0.80)
        y_waist = int(h * 0.84)
        y_bot = int(h * 0.968)

    raw_mask = Image.new("L", (w, h), 0)
    rm_px = raw_mask.load()

    for y in range(y_top, y_bot):
        for x in range(w):
            in_edit_fg = fg_e_px[x, y] > 128
            in_base_fg = fg_b_px[x, y] > 128
            er, eg, eb = e_px[x, y]
            br, bg, bb = b_px[x, y]
            max_diff = max(abs(er - br), abs(eg - bg), abs(eb - bb))

            if category == "tops":
                # Strip black bike-shorts pixels below y=43.5% inside center torso (e.g. under cropped hoodie tank & baby tee)
                if y >= int(h * 0.435) and int(w * 0.41) <= x <= int(w * 0.59) and is_base_black_shorts(er, eg, eb):
                    continue
                if y <= y_waist:
                    if in_edit_fg or (in_base_fg and max_diff > diff_thresh):
                        rm_px[x, y] = 255
                else:
                    if in_edit_fg and not is_studio_gray(er, eg, eb) and max_diff > diff_thresh:
                        rm_px[x, y] = 255
            elif category == "bottoms":
                if in_edit_fg and not is_studio_gray(er, eg, eb):
                    if y < int(h * 0.872):
                        if max_diff > diff_thresh or y < int(h * 0.84):
                            rm_px[x, y] = 255
                    else:
                        # Cleanly exclude white sock toes & sock shadows so shoes (z-10) pop cleanly!
                        if not is_white_sock_zone(er, eg, eb) and max_diff > diff_thresh:
                            rm_px[x, y] = 255
            else:  # footwear
                if (in_edit_fg or in_base_fg) and max_diff > diff_thresh:
                    rm_px[x, y] = 255

    closed = raw_mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    strict_fg = ImageChops.lighter(fg_edit, fg_base) if category == "tops" else fg_edit
    cleaned = ImageChops.darker(closed, strict_fg)

    if category in ("tops", "bottoms"):
        cleaned = keep_largest_component(cleaned)

    # Smooth 7px top boundary fade on tops
    if category == "tops":
        cpx = cleaned.load()
        for dy in range(7):
            yy = y_top + dy
            if 0 <= yy < h:
                factor = dy / 7.0
                for x in range(w):
                    cpx[x, yy] = int(cpx[x, yy] * factor)

    alpha = cleaned.filter(ImageFilter.GaussianBlur(radius=0.6))
    out = edit_rgb.convert("RGBA")
    out.putalpha(alpha)

    if category == "bottoms":
        out = extend_bottom_high_waist(out, edit_rgb, waist_bounds)

    return out


def make_editorial_product_card(edited_im: Image.Image, category: str, out_path: Path) -> None:
    im = edited_im.convert("RGB")
    w, h = im.size
    if category == "tops":
        cy = int(h * 0.355)
        box_s = int(w * 0.72)
    elif category == "bottoms":
        cy = int(h * 0.705)
        box_s = int(w * 0.72)
    else:
        cy = int(h * 0.885)
        box_s = int(w * 0.50)

    cx = w // 2
    half = box_s // 2
    x0 = max(0, cx - half)
    y0 = max(0, min(h - box_s, cy - half))
    crop = im.crop((x0, y0, x0 + box_s, y0 + box_s)).resize((800, 800), Image.Resampling.LANCZOS)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    crop.save(out_path, "JPEG", quality=90, optimize=True)


def run_all() -> None:
    LAYERS_DIR.mkdir(parents=True, exist_ok=True)
    PRODUCTS_DIR.mkdir(parents=True, exist_ok=True)
    female_base = Image.open(TRYON_DIR / "female-base.jpg").convert("RGB")
    waist_bounds = get_torso_waist_bounds(female_base)

    assets = [
        ("sol-top-01", "tops", ART / "f_sol_top_08_1796020678917.jpg"),
        ("sol-top-02", "tops", ART / "f_top_02_1796022171701.jpg"),
        ("sol-top-03", "tops", ART / "f_top_03_1796022186930.jpg"),
        ("sol-top-04", "tops", ART / "f_top_04_1796022202194.jpg"),
        ("sol-btm-01", "bottoms", ART / "f_btm_01_1796022177917.jpg"),
        ("sol-btm-02", "bottoms", ART / "f_btm_02_1796022185981.jpg"),
        ("sol-btm-03", "bottoms", ART / "f_btm_03_1796022204653.jpg"),
        ("sol-shs-01", "footwear", ART / "f_shs_01_1796022169834.jpg"),
        ("sol-shs-02", "footwear", ART / "f_shs_02_1796022187511.jpg"),
        ("sol-shs-03", "footwear", ART / "f_shs_03_1796022203295.jpg"),
    ]

    extracted: dict[str, Image.Image] = {}
    for slug, cat, src in assets:
        im = Image.open(src).convert("RGB")
        layer = extract_zone_layer(female_base, im, cat, waist_bounds, slug=slug)
        layer.save(LAYERS_DIR / f"{slug}.png", "PNG", optimize=True)
        make_editorial_product_card(im, cat, PRODUCTS_DIR / f"{slug}.jpg")
        extracted[slug] = layer
        print(f"Extracted v4 {slug} ({cat})")

    combos = [
        ("qa_look_1_v4.jpg", ["sol-shs-01", "sol-btm-03", "sol-top-02"]),
        ("qa_look_2_v4.jpg", ["sol-shs-02", "sol-btm-01", "sol-top-04"]),
        ("qa_look_3_v4.jpg", ["sol-shs-03", "sol-btm-02", "sol-top-03"]),
        ("qa_look_4_v4.jpg", ["sol-shs-01", "sol-btm-01", "sol-top-01"]),
    ]
    for out_name, slugs in combos:
        canvas = female_base.convert("RGBA")
        for s in slugs:
            canvas.alpha_composite(extracted[s], (0, 0))
        canvas.convert("RGB").save(ART / out_name, "JPEG", quality=92)
        print(f"Saved {out_name}")


if __name__ == "__main__":
    run_all()
