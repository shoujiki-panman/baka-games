# バカゲー集

ブラウザで遊べる3Dのバカゲーです。スマホでも動きます。

遊ぶ: https://shoujiki-panman.github.io/baka-games/

- [逃げそうめん](https://shoujiki-panman.github.io/baka-games/somen/): そうめんになって、空から降ってくる巨大な箸から逃げ切れ。
- [超音速土下座](https://shoujiki-panman.github.io/baka-games/dogeza/): 時速1200kmで滑って、社長の靴の直前で止まれ。
- [除夜の鐘、月で突く](https://shoujiki-panman.github.io/baka-games/joya/): 丸太、マグロ、軽トラ、新幹線。最後は月で突く。
- [宇宙鏡餅](https://shoujiki-panman.github.io/baka-games/mochi/): 鏡餅を積んで、雲を抜けて、月まで行け。
- [猫が膝にいるので](https://shoujiki-panman.github.io/baka-games/neko/): 動けないので、腕だけ伸ばして用事を済ませる。
- [乗車率1000%](https://shoujiki-panman.github.io/baka-games/rush/): 帰省ラッシュの電車に、押し込めるだけ押し込む。
- [サンタ、投げる](https://shoujiki-panman.github.io/baka-games/santa/): 夜明けまで45秒。プレゼントを、全部投げて配る。
- [仕事してるフリ](https://shoujiki-panman.github.io/baka-games/sabori/): 会社員の群れに紛れてサボり、サボっている同僚を通報する。
- [社長、1階です](https://shoujiki-panman.github.io/baka-games/daruma/): 社長室だけ残して、ビルを一瞬で引き抜く。指1回の勝負。
- [スマホ、顔に落ちる](https://shoujiki-panman.github.io/baka-games/kao/): 寝る前のスマホが、顔に落ちてくる。鼻まで何mmで受け止められるか。
- [トイレまで、300m](https://shoujiki-panman.github.io/baka-games/toire/): 波が来た。人混みを縫って、駅のトイレまで走れ。
- [ちょっと散歩](https://shoujiki-panman.github.io/baka-games/sanpo/): 柴犬の散歩に出たら、飼い主が宙を舞った。看板も自転車もこわして、弁償額をふやす。
- [日程調整](https://shoujiki-panman.github.io/baka-games/nittei/): AI秘書どうしが、殴り合って予定を決める。字幕だけは、丁寧なビジネス敬語。
- [らくがき発車](https://shoujiki-panman.github.io/baka-games/rakugaki/): 机に指で車を描くと、ヘタなまま走りだす。煙が出たら叩いて直し、壊れたらつまんで積む。カメラで遊ぶAR。

## 作り方

`rakugaki/` は `index.html` を直接編集します。ほかは `src/` を直したら `npm i && npm run build` で `assets/` に圧縮版を書き出します。描画は [three.js](https://threejs.org/) です（`rakugaki/` は Canvas と [Matter.js](https://brm.io/matter-js/)、手の検出は [MediaPipe Hands](https://github.com/google-ai-edge/mediapipe)）。
`sanpo/*.webp` は `shiba-demo/assets/` の写真素材を切り分けたもの（`tools/sanpo-atlas.py` と `tools/sanpo-cast.py` で作成。拡大に [Real-ESRGAN](https://github.com/xinntao/Real-ESRGAN) を使用）。
`fonts/` は使う文字だけを抜き出したもの（元フォントは SIL Open Font License、`fonts.py` で作成）。
