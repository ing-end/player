const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

async function generateIcons() {
  const svgPath = path.join(__dirname, '..', 'public', 'icon.svg');
  const pngPath = path.join(__dirname, '..', 'public', 'icon.png');
  const icoPath = path.join(__dirname, '..', 'public', 'icon.ico');

  try {
    await sharp(svgPath)
      .resize(1024, 1024)
      .png()
      .toFile(pngPath);

    console.log('PNG 图标已生成:', pngPath);

    fs.copyFileSync(pngPath, icoPath);
    console.log('ICO 图标已生成:', icoPath);
    console.log('设计完成 - "Luminous Flow" 流媒体电影风格');
  } catch (error) {
    console.error('生成图标失败:', error);
  }
}

generateIcons();
