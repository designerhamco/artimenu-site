/*
 * 메인 "메뉴판이 이런 것까지 해요" 카드가 들어 올린 부분만 잘라 둔 그림 (public/assets/home-v1/crop-*.webp).
 * 긴 메뉴판 그림을 상자 안에서 밀어 보여 주면, 그림이 오기 전에는 높이가 0이라 상자 밖으로 계산되어 아이폰이 불러오지 않는다.
 * node scripts/build-home-feature-crops.mjs
 */
import sharp from "sharp";
const DIR = "public/assets/home-v1/";
// [그림, 카드 안 높이, 그림 너비, 왼쪽, 위] — CSS px, 카드 너비는 360.
const CROPS = [["phone-sale", 109], ["phone-ko", 106], ["phone-en", 82, 387.8, -13.9, -435.6], ["phone-ja", 88], ["phone-zh", 65], ["phone-widget", 193, 410.5, -25.3, -620.2], ["phone-notice", 83, 557.1, -168.6, -1164.3]];
for (const [file, height, width = 387.8, left = -13.9, top = -434.6] of CROPS) {
  const source = sharp(`${DIR}${file}.webp`), scale = (await source.metadata()).width / width;
  const out = await source.extract({ left: Math.round(-left * scale), top: Math.round(-top * scale), width: Math.round(360 * scale), height: Math.round(height * scale) })
    .webp({ quality: 90 }).toFile(`${DIR}${file.replace("phone-", "crop-")}.webp`);
  console.log(file, out.width, out.height, out.size);
}
