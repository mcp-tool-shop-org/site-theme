<p align="center">
  <a href="README.ja.md">日本語</a> | <a href="README.zh.md">中文</a> | <a href="README.es.md">Español</a> | <a href="README.fr.md">Français</a> | <a href="README.hi.md">हिन्दी</a> | <a href="README.it.md">Italiano</a> | <a href="README.md">English</a>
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

[![Pontuação M8ven](https://m8ven.ai/badge/mcp/mcp-tool-shop-org/site-theme)](https://m8ven.ai/mcp/mcp-tool-shop-org/site-theme?s=readme)

<p align="center">
  <a href="#modelosformulários">Templates</a> &middot;
  <a href="#guia-de-início-rápido">Quick Start</a> &middot;
  <a href="#porta-da-frente">Front Door</a> &middot;
  <a href="#tokens-de-design">Design Tokens</a> &middot;
  <a href="#componentes">Components</a> &middot;
  <a href="#implementar">Deploy</a> &middot;
  <a href="#licença">License</a>
</p>

---

## Modelos/Formulários

Escolha um modelo, crie a estrutura, desenvolva. Todos os modelos são entregues com testes de integração contínua e prontos para serem usados no GitHub Pages.

| Modelo | Descrição | Páginas |
|----------|-------------|-------|
| **default** | Página inicial do projeto, com destaque para os principais aspetos, funcionalidades e exemplos de código. | 1 |
| **docs** | Site de documentação com barra de navegação lateral e seções de conteúdo. | 1 |
| **product** | Página de destino de marketing com informações sobre preços, depoimentos e chamadas para ação. | 1 |
| **portfolio** | Grade de catálogo com opção de filtro para ferramentas, projetos ou qualquer coleção. | 1 |
| **app** | Painel de controlo multi-inquilino SaaS com controlo de acesso baseado em funções (RBAC), funcionalidades opcionais e encaminhamento de espaços de trabalho. | 31 |
| **tool** | Página de apresentação do pacote CLI/MCP/npm, com comandos, fluxo de trabalho e exemplos. | 1 |

```bash
npx @mcptoolshop/site-theme list-templates            # see all options
npx @mcptoolshop/site-theme list-templates --json      # machine-readable output
npx @mcptoolshop/site-theme init --template app        # scaffold a template
npx @mcptoolshop/site-theme init --template app --dry-run   # preview files
npx @mcptoolshop/site-theme init --out ../other-repo   # scaffold into another directory
```

---

## Guia de Início Rápido

### Crie a estrutura básica de um novo site

```bash
npx @mcptoolshop/site-theme init
cd site && npm install
npm run dev
```

Isto cria um diretório `site/` com o Astro 7 + Tailwind + tema configurados, além de um fluxo de trabalho GitHub para as páginas. A importação de CSS, o caminho `@source` e o caminho base já vêm pré-configurados — não é necessário nenhum ajuste manual. Os projetos existentes que usam o Astro 5 ou 6 continuam a funcionar (`peerDependencies.astro` é `>=5`).

### Edite o seu conteúdo

Todo o conteúdo da página está armazenado em `site/src/site-config.ts`. Edite o objeto de configuração para personalizar a sua página inicial:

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

## Porta da frente

o site-theme cria a «fachada» de um repositório, ou seja, a sua apresentação mais amigável; o «front-door» verifica a sua «fachada» para agentes/máquinas — o arquivo README, `AGENTS.md` e `llms.txt` — que são os primeiros elementos que os utilizadores, agentes e ferramentas consultam. O princípio é a verificação em primeiro lugar: não cria texto por si, mas comprova que o texto que criou é verdadeiro e conciso.

```bash
npx @mcptoolshop/site-theme front-door verify                  # audit; exits 1 if the gate fails
npx @mcptoolshop/site-theme front-door verify --run-doctests   # also compile/run fenced JS examples
npx @mcptoolshop/site-theme front-door init                    # scaffold a minimal, verify-clean front door
npx @mcptoolshop/site-theme front-door standard                # print the front-door spine
npx @mcptoolshop/site-theme front-door eval                    # the verifier's self-eval receipt
npx @mcptoolshop/site-theme front-door mcp                     # start the MCP server (agents call verify)
```

Ele encaminha cada afirmação documentada para a evidência que a pode comprovar — caminhos/scripts/ligações inválidos, duplicação de AGENTS.md↔README, falta de confiança no selo de estado, exemplos de importações versus o `exports` real (e, com `--run-doctests`, que os exemplos realmente são compilados e executados), afirmações de origem versus a comprovação real e excesso de informações (tamanho/legibilidade/limite de diretivas para `AGENTS.md`). As descobertas são classificadas por ordem de risco em quatro categorias: Verificado/Contraditório/Ausente/Não verificável.

Utilize-o de forma programática (o sistema «shipcheck» faz uso disto):

```js
import { verify } from '@mcptoolshop/site-theme/front-door';

const scorecard = verify({ root: process.cwd() });
if (!scorecard.gate.pass) process.exit(1);
```

Ou deixe que um agente o execute: `front-door mcp` inicia um servidor MCP sem dependências (stdio), expondo `front_door_verify` (apenas para leitura por padrão; passe `--allow-doctests` no início do servidor para ativar os testes de código JavaScript executáveis) — o agente recebe a mesma estrutura de resultados.

Consulte a [referência da Front Door](docs/front-door.md) e o [Guia de arquitetura e atualização](ARCHITECTURE.md) para obter a lista completa de canais, limites e notas sobre a migração `1.x → 2.x`.

---

## Tokens de design

O tema distribui os tokens de design semântico por meio de `styles/theme.css`. Os componentes fazem referência a esses tokens em vez de utilizarem cores predefinidas, o que permite alterar a aparência de todo o tema ao substituir alguns valores.

### Tokens padrão

| Token | Padrão / Predefinido | Usado para |
|-------|---------|----------|
| `--color-surface` | `#09090b` | Cor de fundo da página |
| `--color-surface-raised` | `#18181b` | Elementos em destaque, blocos de código |
| `--color-surface-strong` | `#27272a` | Distintivos, fundos em destaque. |
| `--color-edge` | `#27272a` | Bordas decorativas principais |
| `--color-edge-subtle` | `#18181b` | Bordas finas para cartões/tabelas |
| `--color-edge-interactive` | `#71717a` | Elementos de entrada e controles interativos (`>= 3.0:1` WCAG 1.4.11) |
| `--color-heading` | `#fafafa` | Títulos, texto principal |
| `--color-body` | `#e4e4e7` | Texto principal / texto secundário |
| `--color-muted` | `#d4d4d8` | Texto sem som/áudio. |
| `--color-dim` | `#a1a1aa` | Etiquetas, descrições |
| `--color-accent` | `#34d399` | Indicadores de estado |
| `--color-action` | `#fafafa` | Cor de fundo do botão principal |
| `--color-action-text` | `#09090b` | Texto do botão principal |
| `--color-action-hover` | `#e4e4e7` | Estado de passagem do cursor sobre o botão principal. |

### Personalização

Substitua qualquer token no ficheiro `global.css` do seu site, adicionando um bloco `@theme` após as importações:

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

Os tokens geram utilitários padrão do Tailwind v4 (`bg-surface`, `text-heading`, `border-edge`, etc.), para que você também possa usá-los em seus próprios componentes.

---

## Componentes

Importe os componentes individualmente do pacote:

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

O tema inclui 17 componentes Astro, distribuídos por cinco categorias: modelos de layout, secções de conteúdo, blocos de marketing, portfólio e documentação.

### BaseLayout

Layout de página completa com cabeçalho fixo (logotipo, links de navegação, botões GitHub / do pacote) e rodapé. O espaço nomeado `head` é o ponto de extensão para tags adicionais `<head>` (imagem OG, JSON-LD, pré-conexão).

| Adereço/acessório/objeto de cena. | Tipo | Descrição |
|------|------|-------------|
| `title` | `string` | Página `<title>` |
| `description` | `string` | Metadescrição |
| `logoBadge` | `string` | Emblema com 1 a 2 caracteres (por exemplo, `"RS"`) |
| `brandName` | `string` | Nome no cabeçalho |
| `nav` | `{ href, label }[]` | Âncoras para links de navegação (opcional, o padrão é `[]`) |
| `repoUrl` | `string` | URL do repositório GitHub |
| `packageUrl?` | `string` | Lista do registo principal (npm, PyPI, crates.io, …). O rótulo é derivado do host. |
| `packageLabel?` | `string` | Opção para substituir o rótulo de exibição padrão de `packageUrl`. |
| `npmUrl?` | `string` | Alias obsoleto para `packageUrl` |
| `footerText` | `string` | Texto do rodapé (é permitido o uso de HTML) |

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

### Herói

Imagem de destaque com efeito de gradiente, exibindo um ícone de status, um título, botões de chamada para ação e, opcionalmente, cartões com pré-visualizações de código.

| Adereço/acessório/objeto de cena. | Tipo | Descrição |
|------|------|-------------|
| `badge` | `string` | Texto do ícone de estado. |
| `headline` | `string` | Título principal |
| `headlineAccent` | `string` | Sufixo atenuado/suavizado |
| `description` | `string` | Descrição (é permitido o uso de HTML) |
| `primaryCta` | `{ href, label }` | Botão principal |
| `secondaryCta` | `{ href, label }` | Botão secundário |
| `previews` | `{ label, code }[]` | Cartões de visualização de código (opcional) |

### Secção

Contêiner de seção com âncora `id`, título e subtítulo opcional.

### FeatureGrid

Grade de cartões responsiva com 3 colunas. Propriedades: `features: { title, desc }[]`

### DataTable

Tabela com bordas e estrutura em grade. Propriedades: `columns: string[]`, `rows: string[][]`

### CodeCardGrid

Grade com duas colunas de cartões que exibem blocos de código escuros (`code` é escapado por padrão; defina `rawHtml: true` para obter HTML sanitizado). Propriedades: `cards: { title, code, rawHtml? }[]`

### ApiList

Cartões de referência da API empilhados em largura total (`signature` é escapado por padrão; defina `rawSignatureHtml: true` para obter HTML sanitizado). Propriedades: `apis: { signature, description, rawSignatureHtml? }[]`

### FilterBar

Barra de pesquisa e filtragem por etiquetas no lado do cliente para layouts de portfólio. Propriedades: `tags: string[]`, `searchable?: boolean`, `searchPlaceholder?: string`

### PortfolioGrid

Grade de cartões configurável com indicadores de estado, agrupamento por categoria e imagens/indicadores de reserva. Propriedades: `items: PortfolioItem[]`, `columns?: 2 | 3 | 4`, `groupByCategory?: boolean`

### DocLayout

Layout de duas colunas com barra lateral recolhível e área de conteúdo principal. Utilizado pelo modelo **docs**. Propriedades: `sidebar: SidebarGroup[]`, `currentPath: string`

### Barra lateral

Lista de navegação agrupada com destaque para o link ativo. Propriedades: `groups: SidebarGroup[]`, `currentPath?: string`

### TableOfContents

Navegação por títulos na página. Propriedades: `headings?: { text, id, depth }[]`

### ContentSection

Bloco de conteúdo vinculado a uma âncora que renderiza HTML através de `set:html`. Propriedades: `id: string`, `title: string`, `content: string`

### SocialProof

Barra de estatísticas com título e pares de valor/rótulo. Propriedades: `headline?: string`, `stats?: { value, label }[]`

### PricingGrid

Cartões de preços responsivos com destaque para a categoria "Popular". Propriedades: `tiers?: PricingTier[]`

### TestimonialGrid

Cartões de citação de duas colunas com as iniciais do avatar como fallback. Propriedades: `testimonials?: { quote, author, role, avatarUrl? }[]`

### CtaBanner

Banner de chamada para ação em tela cheia com gradiente. Propriedades: `headline: string`, `description?: string`, `cta: { href, label }`

---

## Tipos de seção

O array `sections` na sua configuração suporta estes valores `kind`:

| Tipo | Componente | Propriedades |
|------|-----------|-------|
| `features` | FeatureGrid | `features: { title, desc }[]` |
| `data-table` | DataTable | `columns: string[]`, `rows: string[][]` |
| `code-cards` | CodeCardGrid | `cards: { title, code }[]` |
| `api` | ApiList | `apis: { signature, description }[]` |

As seções são renderizadas na ordem em que aparecem no array.

---

## Implementar

A CLI `init` cria `.github/workflows/pages.yml` automaticamente. Para colocar online:

1. Envie seu repositório para GitHub
2. Vá para o seu repositório → **Configurações → Páginas**
3. Em **Construção e implementação**, defina **Origem** como **GitHub Actions**
4. Faça qualquer alteração em `site/` para acionar a primeira construção

O seu site estará online em `https://<org>.github.io/<repo>/`.

---

## Segurança e Escopo de Dados

| Aspecto | Detalhe |
|--------|--------|
| **Data touched** | Tema: Componentes Astro, tokens CSS, configuração do site no momento da construção. Front-end: README / AGENTS.md / llms.txt / CLAUDE.md no disco. |
| **Data NOT touched** | Sem contas de usuário, sem estado do site em tempo de execução, sem análises, sem APIs de terceiros |
| **Permissions** | Leitura: código-fonte do projeto. Escrita: `init` escreve `site/` no diretório de trabalho atual (ou `--out`). A verificação é apenas para leitura, a menos que `--run-doctests`. |
| **Network** | Desativado por padrão. MCP é stdio. `--run-doctests` é a execução opcional de um processo filho; não instala pacotes nem abre uma rede. |
| **Telemetry** | Nenhum dado coletado ou enviado |

### Propriedades HTML (set:html)

Várias propriedades de componentes renderizam HTML bruto através da diretiva `set:html` do Astro. Se a sua fonte de dados não for confiável (conteúdo gerado pelo usuário, APIs externas), **sanitize o HTML antes de passá-lo** usando uma biblioteca como [DOMPurify](https://github.com/cure53/DOMPurify) ou [sanitize-html](https://github.com/apostrophecms/sanitize-html).

| Componente | Propriedades que usam set:html |
|-----------|---------------------|
| BaseLayout | `footerText` |
| Herói | `badge`, `description` |
| CodeCardGrid | `cards[].code` (apenas quando `rawHtml: true`; escapado por padrão) |
| ApiList | `apis[].description` (`apis[].signature` apenas quando `rawSignatureHtml: true`; escapado por padrão) |
| ContentSection | `content` |

Consulte [SECURITY.md](SECURITY.md) para relatar vulnerabilidades.

## Avaliação

| Categoria | Pontuação |
|----------|-------|
| A. Segurança | 10 |
| B. Tratamento de Erros | 10 |
| C. Documentação do Operador | 10 |
| D. Boas Práticas de Implementação | 10 |
| E. Identidade (suave) | 10 |
| **Overall** | **50/50** |

> Auditoria completa: [SHIP_GATE.md](SHIP_GATE.md) · [SCORECARD.md](SCORECARD.md)

## Licença

MIT

---

Criado por [MCP Tool Shop](https://mcp-tool-shop.github.io/)
