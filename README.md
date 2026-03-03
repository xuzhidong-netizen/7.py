# 社交舞歌单制作工具

一个基于 React + TypeScript + Vite 的静态前端工具，用来整理舞会歌单、扫描曲库、按规则排序，并导出歌曲合集、Excel 和歌单图片。

线上地址：
[https://xuzhidong-netizen.github.io/7.py/](https://xuzhidong-netizen.github.io/7.py/)

## 主要功能

- 上传本次歌单固定歌曲，自动解析文件名、歌手、舞种和时长
- 上传整批曲库文件，按目标时长和舞种比例自动抽歌
- 按舞会规则智能排序
- 支持手动编辑、拖拽调整、替换歌曲、撤回和重置
- 导出：
  - 重命名后的 MP3 压缩包
  - 普通歌单 Excel
  - 美化歌单 Excel
  - 歌单 PNG 图片
  - 多首歌曲合并后的 MP3

## 文件名约定

推荐格式：

```text
序号-歌曲名-歌手-舞种.mp3
```

例如：

```text
01-夜来香-邓丽君-慢四.mp3
12-月亮代表我的心-邓丽君-中三.flac
```

如果文件名信息不完整，程序会尽量从音频元数据里补齐；舞种仍无法识别时会标记为 `未知`。

## 本地开发

```bash
npm ci
npm run dev
```

开发环境访问：

```text
http://localhost:5173/
```

生产构建：

```bash
npm run build
```

Lint：

```bash
npm run lint
```

## 部署

仓库配置为 GitHub Pages 项目页，发布目标是 `xuzhidong-netizen/7.py`。

已包含工作流文件：

- `.github/workflows/deploy.yml`

工作流会在 `main` 分支推送后自动：

1. 安装依赖
2. 执行 `npm run build`
3. 将 `dist/` 发布到 GitHub Pages

Vite 在生产构建时会自动使用 `base=/7.py/`，适配项目页路径。

## 核心规则说明

### 智能排序

排序逻辑位于 `src/utils/playlistSorter.ts`，主要策略：

- 将集体舞和普通舞曲分开处理
- 普通舞曲按舞种交错排列，避免同类扎堆
- 可限制：
  - 连续 3 首拉手舞
  - 连续 3 首架型舞
  - 连续 2 首快节奏舞曲
  - 结尾必须是慢四
- 集体舞按配置间隔插入，并尽量避免连续同类
- 对稀缺舞种优先保留，避免在同一段里过早消耗

### 曲库抽歌

抽歌逻辑位于 `src/utils/libraryScanner.ts`，主要策略：

- 固定歌曲优先保留
- 目标总时长按分钟换算成秒
- 集体舞按“间隔 + 平均单曲时长”估算插入数量
- 主歌部分按舞种比例分配目标时长
- 每种舞种从对应分组中随机抽取，直到接近目标时长
- 若总曲数或总时长不足，再从剩余曲库补齐

## 目录结构

```text
src/
  components/      UI 和业务组件
  hooks/           自定义 hooks
  lib/             通用工具
  types/           类型和默认配置
  utils/           音频解析、排序、导出等核心逻辑
public/
  library.json     预扫描曲库数据
scan-library.cjs   本地批量扫描曲库脚本
```

## 备注

- 这是纯前端项目，不依赖后端服务
- 合并 MP3 依赖浏览器的 Web Audio API，超大文件会占用较多内存
- GitHub Pages 站点首次发布可能需要等待几分钟生效
