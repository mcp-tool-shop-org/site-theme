<p align="center">
  <a href="README.md">English</a> | <a href="README.zh.md">中文</a> | <a href="README.es.md">Español</a> | <a href="README.fr.md">Français</a> | <a href="README.hi.md">हिन्दी</a> | <a href="README.it.md">Italiano</a> | <a href="README.pt-BR.md">Português (BR)</a>
</p>

<p align="center">
  <img src="https://raw.githubusercontent.com/mcp-tool-shop-org/site-theme/main/assets/preview.png" alt="site-theme preview" width="800" />
</p>

<h1 align="center">@mcptoolshop/site-theme</h1>

<p align="center">
  Multi-template Astro toolkit for landing pages, docs, product sites, portfolios, and SaaS dashboards —<br/>
  plus <strong>front-door</strong>, the verifier for a repo's AI-native README / AGENTS.md / llms.txt.<br/>
  Dark palette · Tailwind CSS v4 · GitHub Pages ready.
</p>

<p align="center">
  <a href="https://github.com/mcp-tool-shop-org/site-theme/actions/workflows/ci.yml"><img src="https://github.com/mcp-tool-shop-org/site-theme/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://www.npmjs.com/package/@mcptoolshop/site-theme"><img src="https://img.shields.io/npm/v/@mcptoolshop/site-theme" alt="npm version" /></a>
  <img src="https://img.shields.io/badge/templates-default_·_docs_·_product_·_portfolio_·_app_·_tool-34d399" alt="Templates: default · docs · product · portfolio · app · tool" />
  <a href="https://mcp-tool-shop-org.github.io/site-theme/"><img src="https://img.shields.io/badge/Landing_Page-live-blue" alt="Landing Page" /></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/mcp-tool-shop-org/site-theme"><img src="https://api.scorecard.dev/projects/github.com/mcp-tool-shop-org/site-theme/badge" alt="OpenSSF Scorecard" /></a>
  <a href="https://www.bestpractices.dev/projects/17788"><img src="https://www.bestpractices.dev/projects/17788/badge" alt="OpenSSF Best Practices" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-brightgreen" alt="MIT License" /></a>
</p>

[![M8ven スコア](https://m8ven.ai/badge/mcp/mcp-tool-shop-org/site-theme)](https://m8ven.ai/mcp/mcp-tool-shop-org/site-theme?s=readme)

<p align="center">
  <a href="#テンプレート">Templates</a> &middot;
  <a href="#クイックスタート">Quick Start</a> &middot;
  <a href="#フロントドア">Front Door</a> &middot;
  <a href="#デザイントークン">Design Tokens</a> &middot;
  <a href="#コンポーネント">Components</a> &middot;
  <a href="#デプロイ">Deploy</a> &middot;
  <a href="#ライセンス">License</a>
</p>

---

## テンプレート

テンプレートを選択し、スキャフォールディングを行い、ビルドします。すべてのテンプレートには、CIテストが施され、GitHub Pagesに対応した状態で提供されます。

| テンプレート | 説明 | Pages |
|----------|-------------|-------|
| **default** | ヒーロー、機能、コード例を備えたプロジェクトのランディングページ | 1 |
| **docs** | サイドバーナビゲーションとコンテンツセクションを備えたドキュメントサイト | 1 |
| **product** | 価格、お客様の声、CTAを備えたマーケティングランディングページ | 1 |
| **portfolio** | ツール、プロジェクト、またはその他のコレクションのフィルタリング可能なカタロググリッド | 1 |
| **app** | RBAC、フィーチャーフラグ、ワークスペースルーティングを備えたマルチテナントのSaaSダッシュボード | 31 |
| **tool** | CLI / MCP / npmパッケージのランディングページ。コマンド、ワークフロー、および実証が含まれます。 | 1 |

```bash
npx @mcptoolshop/site-theme list-templates            # see all options
npx @mcptoolshop/site-theme list-templates --json      # machine-readable output
npx @mcptoolshop/site-theme init --template app        # scaffold a template
npx @mcptoolshop/site-theme init --template app --dry-run   # preview files
npx @mcptoolshop/site-theme init --out ../other-repo   # scaffold into another directory
```

---

## クイックスタート

### 新しいサイトをスキャフォールディングします

```bash
npx @mcptoolshop/site-theme init
cd site && npm install
npm run dev
```

これにより、Astro 7 + Tailwind + テーマが連携した状態で、`site/`ディレクトリが作成され、さらにGitHub Pagesワークフローが追加されます。CSSインポート、`@source`パス、およびベースパスはすべて事前に構成されており、手動での設定は必要ありません。Astro 5または6を使用している既存のユーザーは、引き続き使用できます（`peerDependencies.astro`は`>=5`です）。

### コンテンツを編集します

すべてのページコンテンツは`site/src/site-config.ts`に保存されています。ランディングページをカスタマイズするには、configオブジェクトを編集します。

```typescript
import type { SiteConfig } from '@mcptoolshop/site-theme';

export const config: SiteConfig = {
  title: '@mcptoolshop/my-tool',
  description: 'What my tool does.',
  logoBadge: 'MT',
  brandName: 'my-tool',
  repoUrl: 'https://github.com/mcp-tool-shop-org/my-tool',
  packageUrl: 'https://www.npmjs.com/package/@mcptoolshop/my-tool',
  footerText: 'MIT Licensed',

  hero: { /* ... */ },
  sections: [ /* ... */ ],
};
```

---

## フロントドア

site-themeは、リポジトリの**人間が閲覧する**フロントドアをレンダリングします。**front-door**は、その**エージェント/マシン**フロントドア（README、`AGENTS.md`、および`llms.txt`）を検証します。これは、人間、エージェント、およびツールが最初に読むものです。これは、まず検証を行うように設計されており、文章を自動的に作成するのではなく、文章が真実であり、簡潔であることを証明します。

```bash
npx @mcptoolshop/site-theme front-door verify                  # audit; exits 1 if the gate fails
npx @mcptoolshop/site-theme front-door verify --run-doctests   # also compile/run fenced JS examples
npx @mcptoolshop/site-theme front-door init                    # scaffold a minimal, verify-clean front door
npx @mcptoolshop/site-theme front-door standard                # print the front-door spine
npx @mcptoolshop/site-theme front-door eval                    # the verifier's self-eval receipt
npx @mcptoolshop/site-theme front-door mcp                     # start the MCP server (agents call verify)
```

各ドキュメント化された主張を、それを裏付ける証拠にルーティングします。これには、存在しないパス/スクリプト/リンク、AGENTS.md↔READMEの重複、ステータスバッジの信頼性の問題、実際の`exports`に対するサンプルインポート、および（`--run-doctests`を使用すると）、サンプルが実際にコンパイルおよび実行されること、実際の証拠に対するプロビナンスの主張、および過剰な情報（`AGENTS.md`の長さ/可読性/ディレクティブの予算）が含まれます。結果は、リスクに基づいて4つのカテゴリに分類されます。検証済み/矛盾/欠落/検証不能。

プログラムで利用します（shipcheckがこれを使用します）。

```js
import { verify } from '@mcptoolshop/site-theme/front-door';

const scorecard = verify({ root: process.cwd() });
if (!scorecard.gate.pass) process.exit(1);
```

または、エージェントに実行させます。`front-door mcp`は、ゼロ依存のMCPサーバー（stdio）を開始し、`front_door_verify`（デフォルトでは読み取り専用です。サーバーの起動時に`--allow-doctests`を渡すと、実行可能なJS doctestが有効になります）を公開します。エージェントは、同じ構造化されたスコアカードを受信します。

完全なチャンネルリスト、境界、および`1.x → 2.x`移行ノートについては、[フロントドアリファレンス](docs/front-door.md)および[アーキテクチャとアップグレードガイド](ARCHITECTURE.md)を参照してください。

---

## デザイントークン

このテーマには、`styles/theme.css`を介してセマンティックデザイントークンが付属しています。コンポーネントは、ハードコードされた色ではなく、これらのトークンを参照するため、いくつかの値をオーバーライドすることで、テーマ全体を再デザインできます。

### デフォルトのトークン

| トークン | デフォルト値 | 使用箇所 |
|-------|---------|----------|
| `--color-surface` | `#09090b` | ページの背景 |
| `--color-surface-raised` | `#18181b` | 強調された要素、コードブロック |
| `--color-surface-strong` | `#27272a` | バッジ、強調された背景 |
| `--color-edge` | `#27272a` | 主要な装飾ボーダー |
| `--color-edge-subtle` | `#18181b` | カード/テーブルの細いボーダー |
| `--color-edge-interactive` | `#71717a` | インタラクティブな入力とコントロール（`>= 3.0:1` WCAG 1.4.11） |
| `--color-heading` | `#fafafa` | 見出し、主要なテキスト |
| `--color-body` | `#e4e4e7` | 本文/二次テキスト |
| `--color-muted` | `#d4d4d8` | 控えめなテキスト |
| `--color-dim` | `#a1a1aa` | ラベル、説明 |
| `--color-accent` | `#34d399` | ステータスインジケーター |
| `--color-action` | `#fafafa` | 主要なボタンの背景 |
| `--color-action-text` | `#09090b` | 主要なボタンのテキスト |
| `--color-action-hover` | `#e4e4e7` | 主要なボタンのホバー |

### カスタマイズ

サイトの`global.css`で、インポートの後に`@theme`ブロックを追加することで、任意のトークンをオーバーライドします。

```css
@import "tailwindcss";
@import "@mcptoolshop/site-theme/styles/theme.css";
@source "../../node_modules/@mcptoolshop/site-theme";

/* Override tokens */
@theme {
  --color-accent: #60a5fa;          /* blue status dot   */
  --color-surface: #0a0a1a;         /* navy background   */
  --color-action: #60a5fa;          /* blue buttons      */
  --color-action-hover: #3b82f6;
}
```

トークンは、標準のTailwind v4ユーティリティ（`bg-surface`、`text-heading`、`border-edge`など）を生成するため、独自のコンポーネントでも使用できます。

---

## コンポーネント

パッケージから個別にコンポーネントをインポートします。

```astro
---
import BaseLayout from '@mcptoolshop/site-theme/components/BaseLayout.astro';
import Hero from '@mcptoolshop/site-theme/components/Hero.astro';
import Section from '@mcptoolshop/site-theme/components/Section.astro';
import FeatureGrid from '@mcptoolshop/site-theme/components/FeatureGrid.astro';
import DataTable from '@mcptoolshop/site-theme/components/DataTable.astro';
import CodeCardGrid from '@mcptoolshop/site-theme/components/CodeCardGrid.astro';
import ApiList from '@mcptoolshop/site-theme/components/ApiList.astro';
import DocLayout from '@mcptoolshop/site-theme/components/DocLayout.astro';
import Sidebar from '@mcptoolshop/site-theme/components/Sidebar.astro';
import TableOfContents from '@mcptoolshop/site-theme/components/TableOfContents.astro';
import ContentSection from '@mcptoolshop/site-theme/components/ContentSection.astro';
import SocialProof from '@mcptoolshop/site-theme/components/SocialProof.astro';
import PricingGrid from '@mcptoolshop/site-theme/components/PricingGrid.astro';
import TestimonialGrid from '@mcptoolshop/site-theme/components/TestimonialGrid.astro';
import CtaBanner from '@mcptoolshop/site-theme/components/CtaBanner.astro';
import PortfolioGrid from '@mcptoolshop/site-theme/components/PortfolioGrid.astro';
import FilterBar from '@mcptoolshop/site-theme/components/FilterBar.astro';
---
```

このテーマには、5つのカテゴリ（レイアウトシェル、コンテンツセクション、マーケティングブロック、ポートフォリオ、ドキュメント）にまたがる17個のAstroコンポーネントが含まれています。

### BaseLayout

ステッカーヘッダー（ロゴバッジ、ナビゲーションリンク、GitHub /パッケージボタン）とフッターを備えたフルページシェル。名前付きスロット`head`は、追加の`<head>`タグ（OG画像、JSON-LD、preconnect）の拡張ポイントです。

| プロパティ | 型 | 説明 |
|------|------|-------------|
| `title` | `string` | ページの`<title>` |
| `description` | `string` | メタディスクリプション |
| `logoBadge` | `string` | 1〜2文字のバッジ（例：`"RS"`） |
| `brandName` | `string` | ヘッダーの名前 |
| `nav` | `{ href, label }[]` | アンカーナビゲーションリンク（オプション。デフォルトは`[]`） |
| `repoUrl` | `string` | GitHubリポジトリのURL |
| `packageUrl?` | `string` | 主要なレジストリリスト（npm、PyPI、crates.ioなど）。ラベルはホストから派生します。 |
| `packageLabel?` | `string` | `packageUrl`のオプションの表示ラベルのオーバーライド |
| `npmUrl?` | `string` | `packageUrl`の非推奨のエイリアス |
| `footerText` | `string` | フッターテキスト（HTMLを許可） |

```astro
<BaseLayout {title} {description} {logoBadge} {brandName} {repoUrl} packageUrl={config.packageUrl} {footerText}>
  <Fragment slot="head">
    <meta property="og:image" content={ogImage} />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content={ogImage} />
  </Fragment>
  <!-- page body -->
</BaseLayout>
```

### ヒーロー

グラデーションヒーロー。ステータスバッジ、見出し、CTA、およびオプションのコードプレビューカードが含まれます。

| プロパティ | 型 | 説明 |
|------|------|-------------|
| `badge` | `string` | ステータスバッジのテキスト |
| `headline` | `string` | 主要な見出し |
| `headlineAccent` | `string` | 控えめなサフィックス |
| `description` | `string` | 説明（HTMLを許可） |
| `primaryCta` | `{ href, label }` | 主要なボタン |
| `secondaryCta` | `{ href, label }` | 二次ボタン |
| `previews` | `{ label, code }[]` | コードプレビューカード（オプション） |

### セクション

アンカー`id`、見出し、およびオプションのサブタイトルを備えたセクションラッパー。

### FeatureGrid

3列のレスポンシブカードグリッド。プロパティ：`features: { title, desc }[]`

### DataTable

グリッドベースの境界線付きテーブル。プロパティ：`columns: string[]`、`rows: string[][]`

### CodeCardGrid

2列の暗いコードブロックカードのグリッド（`code`はデフォルトでエスケープされます。サニタイズされたHTMLにするには、`rawHtml: true`を設定します）。プロパティ：`cards: { title, code, rawHtml? }[]`

### ApiList

フル幅の積み重ねられたAPIリファレンスカード（`signature`はデフォルトでエスケープされます。サニタイズされたHTMLにするには、`rawSignatureHtml: true`を設定します）。プロパティ：`apis: { signature, description, rawSignatureHtml? }[]`

### FilterBar

ポートフォリオグリッドのクライアント側の検索+タグフィルタリングバー。プロパティ：`tags: string[]`、`searchable?: boolean`、`searchPlaceholder?: string`

### PortfolioGrid

ステータスバッジ、カテゴリグループ化、および画像/バッジのフォールバックを備えた構成可能なカードグリッド。プロパティ：`items: PortfolioItem[]`、`columns?: 2 | 3 | 4`、`groupByCategory?: boolean`

### DocLayout

折りたたみ可能なサイドバーとメインコンテンツエリアを備えた2列のレイアウト。**docs**テンプレートで使用されます。プロパティ：`sidebar: SidebarGroup[]`、`currentPath: string`

### サイドバー

アクティブなリンクを強調表示するグループ化されたナビゲーションリスト。プロパティ：`groups: SidebarGroup[]`、`currentPath?: string`

### TableOfContents

ページ内の見出しナビゲーション。プロパティ：`headings?: { text, id, depth }[]`

### ContentSection

アンカーリンクされたコンテンツブロックで、`set:html`を使用してHTMLをレンダリングします。プロパティ：`id: string`、`title: string`、`content: string`

### SocialProof

見出しと値/ラベルのペアを持つ統計バー。プロパティ：`headline?: string`、`stats?: { value, label }[]`

### PricingGrid

「人気」のティアを強調表示した、レスポンシブな価格設定カード。プロパティ：`tiers?: PricingTier[]`

### TestimonialGrid

アバターの代替画像（イニシャル）を持つ2列の引用カード。プロパティ：`testimonials?: { quote, author, role, avatarUrl? }[]`

### CtaBanner

画面全体に表示されるグラデーションのコールトゥアクションバナー。プロパティ：`headline: string`、`description?: string`、`cta: { href, label }`

---

## セクションの種類

構成ファイル内の`sections`配列は、これらの`kind`値をサポートしています。

| 種類 | コンポーネント | プロパティ |
|------|-----------|-------|
| `features` | FeatureGrid | `features: { title, desc }[]` |
| `data-table` | DataTable | `columns: string[]`, `rows: string[][]` |
| `code-cards` | CodeCardGrid | `cards: { title, code }[]` |
| `api` | ApiList | `apis: { signature, description }[]` |

セクションは、配列内の順序でレンダリングされます。

---

## デプロイ

`init` CLIは、`.github/workflows/pages.yml`を自動的に作成します。公開するには：

1. リポジトリをGitHubにプッシュします。
2. リポジトリに移動し、**設定 → ページ**を選択します。
3. **ビルドとデプロイ**の下で、**ソース**を**GitHub Actions**に設定します。
4. `site/`に任意の変更をプッシュして、最初のビルドを開始します。

サイトは`https://<org>.github.io/<repo>/`で公開されます。

---

## セキュリティとデータ範囲

| 側面 | 詳細 |
|--------|--------|
| **Data touched** | テーマ：Astroコンポーネント、CSSトークン、ビルド時のサイト構成。フロントエンド：README / AGENTS.md / llms.txt / CLAUDE.md（ディスク上）。 |
| **Data NOT touched** | ユーザーアカウント、実行時のサイト状態、分析、サードパーティAPIはありません。 |
| **Permissions** | 読み取り：プロジェクトソース。書き込み：`init`は、現在の作業ディレクトリ（または`--out`）に`site/`を書き込みます。検証は、`--run-doctests`でない限り、読み取り専用です。 |
| **Network** | デフォルトではオフ。MCPはstdioです。`--run-doctests`は、オプションのチャイルドプロセス実行です。パッケージをインストールしたり、ネットワークを開いたりすることはありません。 |
| **Telemetry** | 収集または送信されるデータはありません。 |

### HTMLプロパティ（set:html）

いくつかのコンポーネントプロパティは、Astroの`set:html`ディレクティブを使用して生のHTMLをレンダリングします。データソースが信頼できない場合（ユーザー生成コンテンツ、外部API）、[DOMPurify](https://github.com/cure53/DOMPurify)または[sanitize-html](https://github.com/apostrophecms/sanitize-html)などのライブラリを使用して、**HTMLを渡す前にサニタイズしてください**。

| コンポーネント | set:htmlを使用するプロパティ |
|-----------|---------------------|
| BaseLayout | `footerText` |
| ヒーロー | `badge`, `description` |
| CodeCardGrid | `cards[].code`（`rawHtml: true`の場合のみ。デフォルトではエスケープされます） |
| ApiList | `apis[].description`（`rawSignatureHtml: true`の場合のみ`apis[].signature`。デフォルトではエスケープされます） |
| ContentSection | `content` |

脆弱性報告については、[SECURITY.md](SECURITY.md)を参照してください。

## スコアカード

| カテゴリ | スコア |
|----------|-------|
| A. セキュリティ | 10 |
| B. エラー処理 | 10 |
| C. 運用ドキュメント | 10 |
| D. リリースの衛生管理 | 10 |
| E. 識別（ソフト） | 10 |
| **Overall** | **50/50** |

> 完全な監査：[SHIP_GATE.md](SHIP_GATE.md) · [SCORECARD.md](SCORECARD.md)

## ライセンス

MIT

---

[MCP Tool Shop](https://mcp-tool-shop.github.io/)によって作成されました。
