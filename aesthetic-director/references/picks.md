# 網站與產品介面：選哪個 skill、哪個元件庫

要推薦第三方 skill，或要找現成元件時才讀。使用者說「不要問」的捷徑、只用內建規則做的，都不必讀。手機、簡報影片、靜態視覺的對照表在各自的參考檔。

數量上限與衝突時聽誰的，看 `SKILL.md` 第 5 步。

## 網站

### 主導擇一

| 情況 | 選 |
|---|---|
| 預設、要快 | `frontend-design` |
| 要強烈藝術指導，時間充裕 | `design-taste-frontend` |
| 單頁，最怕一眼看出是 AI 做的 | `hallmark` |
| 賣產品、收名單，重視轉換率 | `landing-page-design` |
| 捲動敘事的品牌頁，餐飲、服務、產品 | `scroll-craft` |
| 有 Google 地圖頁面、沒有官網的小店 | `gmap-landing-page`（繁中） |
| 想並排比較幾個方向 | `oil-ui` |
| 中文情境的原型 | `huashu-design`（它自己會問風格，不要重複問） |
| Vue、Svelte 等，或要依產業查配色 | `ui-ux-pro-max` |
| 要繁中寫的 skill | `ui-design-tw`（原生繁中）、`frontend-design-tw`、`taste-skill-tw`（譯本） |

### 工藝與元件

| 需求 | skill | 元件庫或引擎 |
|---|---|---|
| 進場與微互動 | `animate` | Motion Primitives、Magic UI |
| 捲動敘事 | `gsap-scrolltrigger` | GSAP；非必要不加 Lenis |
| 文字特效 | `animation-vocabulary`（描述模糊時） | React Bits、Fancy |
| 背景 | `shader-glsl`（要自寫時） | Paper Shaders、React Bits |
| 液態金屬、果凍、光束 | `libraries-dev` | Libraries.dev |
| 3D 首屏 | `threejs-animation` | React Three Fiber |
| 影片隨捲動播放 | `oil-motion`、`scroll-film` | |
| 照著某個動畫重做 | `reanimate` | |
| 現成區塊 | | Aceternity、SmoothUI、Magic UI |

依框架換庫：Vue 用 Vue Bits、Inspira UI；Svelte 用 Svelte Bits；純 HTML 用 daisyUI、Uiverse、Anime.js。React Bits 系列在三個框架都有官方版。

### 完工檢查

可用性用 `web-design-guidelines`，AI 味重用 `unslop`，選一個。繁中頁面定稿前可另加 `speak-human-tw` 看文案。

## 產品介面

### 主導擇一

| 情況 | 選 |
|---|---|
| 後台、設定、工具類 | `interface-design` |
| 以圖表與指標為主 | `interface-design`，工藝加 `dashboard-design` 或 `dense-dashboard` |
| 全新產品，連品牌都還沒有 | `frontend-design` |
| 非 React，或要查元件規則 | `ui-ux-pro-max` |
| 重視 token 一致與自動檢查 | `design-screen` |
| 要繁中寫的 skill | `ui-design-tw`；圖表加 `chart-tw` |
| 功能都還沒想清楚 | 先用 `ux-santoryu`（繁中）整理需求，再回來選主導 |

### 基底與元件

先選一個基底，不要從特效庫開始：

- React：shadcn/ui。不想自己組就用 HeroUI。專案已經有 MUI、Ant Design 時沿用，調主題即可。
- Vue：shadcn-vue。Svelte：shadcn-svelte。Angular：t0 UI。

| 需求 | 元件庫 |
|---|---|
| 看板、甘特圖、行事曆 | Kibo UI |
| 表格、側欄、登入、統計區塊 | blocks.so |
| 圖表 | Recharts 打底；造型用 EvilCharts、Bklit；特殊圖型用 Chartory |
| AI 對話、推理、工具呼叫 | AI Elements、prompt-kit、assistant-ui |
| AI 思考狀態、語音 | Libraries.dev（等待超過 2 秒才用） |
| 讓基底元件有過場 | Animate UI（API 與 shadcn 相同） |
| 數字變化、清單增刪 | NumberFlow、AutoAnimate |

### 圖表與完工檢查

- 圖表配色與無障礙用 `color-expert`、`dataviz-a11y`，精簡圖面用 `tufte-data-viz`。
- 檢查選一個：整體改善用 `impeccable`，擔心極端資料用 `break-ui`，裝飾太多用 `unslop-ui`，準備上線用 `frontend-launch-checklist`（繁中）。中英雙語介面看 `localization-design`。
