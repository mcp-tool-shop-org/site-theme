---
import '../styles/global.css';
import BaseLayout from '@mcptoolshop/site-theme/components/BaseLayout.astro';
import DocLayout from '@mcptoolshop/site-theme/components/DocLayout.astro';
import ContentSection from '@mcptoolshop/site-theme/components/ContentSection.astro';
import { config } from '../site-config';
---

<BaseLayout
  title={config.title}
  description={config.description}
  logoBadge={config.logoBadge}
  brandName={config.brandName}
  repoUrl={config.repoUrl}
  handbookUrl={config.handbookUrl}
  handbookLabel={config.handbookLabel}
  packageUrl={config.packageUrl}
  packageLabel={config.packageLabel}
  npmUrl={config.npmUrl}
  footerText={config.footerText}
>
  <DocLayout sidebar={config.sidebar}>
    <h1 class="mb-8 text-3xl font-semibold tracking-tight text-heading md:text-4xl">
      {config.title}
    </h1>
    {config.sections.map((s) => (
      <ContentSection id={s.id} title={s.title} content={s.content} />
    ))}
  </DocLayout>
</BaseLayout>
