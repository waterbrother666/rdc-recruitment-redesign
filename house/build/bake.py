"""把 iso.js 画的小楼按层存成透明图片，写进 ../img，并生成每层的位置表 ../layers.js。
需要 playwright 和 pillow，同时开 4 个浏览器分着存；浏览器不在默认位置时用环境变量 CHROME 指定。"""
import io, json, os
from multiprocessing import Pool
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = Path(__file__).parent
OUT = HERE.parent / "img"
SCALE = lambda name: 3.2 if name.endswith('-open') else 2.4  # 每单位存几个像素；掀开的楼层会推近看，存得更清晰
WORKERS = 4

def bake(part):
    """存第 part 份图层，返回这些图层的位置"""
    pos = {}
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get("CHROME"))
        pages = {}
        for k in (2.4, 3.2):
            pg = pages[k] = b.new_page(viewport={"width": 760, "height": 800}, device_scale_factor=k)
            pg.set_content("<style>*{margin:0}html,body{background:transparent}svg{display:block}</style><body></body>")
            pg.add_script_tag(path=str(HERE / "iso.js"))
        names, box = pg.evaluate("[Object.keys(LAYERS), BOX]")
        for n in names[part::WORKERS]:
            k = SCALE(n)
            pg = pages[k]
            pg.evaluate("n => { document.body.innerHTML = svgOf(n) }", n)
            im = Image.open(io.BytesIO(pg.screenshot(omit_background=True)))
            l, t, r, d = im.getchannel("A").point(lambda a: 255 if a > 2 else 0).getbbox()
            im.crop((l, t, r, d)).save(OUT / f"{n}.webp", quality=88, method=6)
            pos[n] = [round(box[0] + l / k, 2), round(box[1] + t / k, 2), round((r - l) / k, 2), round((d - t) / k, 2)]
        b.close()
    return pos


if __name__ == "__main__":
    with Pool(WORKERS) as pool:
        pos = {k: v for part in pool.map(bake, range(WORKERS)) for k, v in part.items()}
    pos = dict(sorted(pos.items()))
    (HERE.parent / "layers.js").write_text("// 由 build/bake.py 生成：每层图片的左、上、宽、高\nwindow.HOUSE_LAYERS = " + json.dumps(pos) + ";\n")
    print(len(pos), "layers")
