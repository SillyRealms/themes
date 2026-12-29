import {readFileSync, writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {themes, palettes, repository, read} from './catalog.mjs';

const latest = repository + '/releases/latest';
const download = latest + '/download/';
function gallery(mode, zh) {
  const entries = themes.filter(t => t.mode === mode);
  const rows = [];
  for (let i = 0; i < entries.length; i += 2) {
    const cells = entries.slice(i, i + 2).map(t => {
      const image = readFileSync(t.preview);
      assert.equal(image.toString('ascii', 8, 12), 'WEBP');
      const alt = t.name + (zh ? ' 会话截图' : ' session preview');
      const title = '<strong>' + t.name + '</strong> · v' + t.version;
      const label = zh ? '下载 ZIP' : 'Download ZIP';
      return '<td width="50%" align="center">\n' +
        '<a href="' + t.preview + '"><img src="' + t.preview + '" alt="' + alt + '"></a><br>\n' +
        title + ' · <a href="' + download + t.asset + '">' + label + '</a>\n</td>';
    });
    rows.push('<tr>\n' + cells.join('\n') + '\n</tr>');
  }
  return '<table>\n' + rows.join('\n') + '\n</table>';
}

for (const zh of [false, true]) {
  const sections = [
    '# SillyRealms Themes',
    zh ? '[English](README.md) · 简体中文' : 'English · [简体中文](README.zh-CN.md)',
    zh ? '为 [SillyRealms](https://github.com/SillyRealms/SillyRealms) 适配的界面与阅读主题。点击截图查看大图，点击「下载 ZIP」获取单款主题。'
       : 'Interface and reading themes for [SillyRealms](https://github.com/SillyRealms/SillyRealms). Select a screenshot to enlarge it or download a single theme below.',
    zh ? '**安装**　打开「设置 → 导入界面主题」，选择下载的 ZIP，无需解压。重新导入相同 ID 会直接覆盖该主题和配套阅读样式。'
       : '**Install**　Open **Settings → Import interface theme** and select the ZIP without extracting it. Importing the same ID again replaces the theme and its reading style.',
    zh ? '## 深色主题' : '## Dark themes', gallery('dark', zh),
    zh ? '## 浅色主题' : '## Light themes', gallery('light', zh),
    zh ? '## 版本与来源' : '## Releases and credits',
    zh ? '所有截图均来自 SR 中同一段演示会话《雾港来信》。主题包包含界面配色和配套阅读样式。切换主题时，如需配套排版，可在设置中单独切换阅读样式。'
       : 'All screenshots show the same demo session in SR. Each ZIP includes interface colors and a matching reading style. When switching themes, you can also select the corresponding reading style in Settings.',
    '[' + (zh ? '最新版本' : 'Latest release') + '](' + latest + ') · [themes.json](' + download + 'themes.json) · [SHA256SUMS](' + download + 'SHA256SUMS) · [' + (zh ? '贡献指南' : 'Contributing') + '](CONTRIBUTING.md)',
    zh ? '原创代码与主题适配采用 [Apache-2.0](LICENSE)。各上游配色保留原许可，主题包的 theme.css 中也附有声明。'
       : 'Original code and adaptations use [Apache-2.0](LICENSE). Upstream palettes retain their licenses. The notices also travel with each ZIP in theme.css.',
    Object.entries(palettes).map(([id, p]) => {
      const name = themes.find(t => t.palette === id).name.replace(/ (Dark|Light|Mocha|Wave)$/, '');
      return '- [' + name + '](' + p.source + ') · [' + p.license + '](licenses/' + id + '.txt)';
    }).join('\n')
  ];
  const path = zh ? 'README.zh-CN.md' : 'README.md';
  const content = sections.join('\n\n') + '\n';
  if (process.argv.includes('--check')) assert.equal(read(path), content, 'Regenerate ' + path);
  else writeFileSync(path, content);
}
