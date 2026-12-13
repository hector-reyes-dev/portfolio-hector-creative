// Feature: Retirar placeholders visibles y alinear copy y enlaces de proyectos para v1
// @vitest-environment node

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import CaseWindow from '../../components/organisms/CaseWindow.astro';
import ProjectsSection from '../../components/organisms/ProjectsSection.astro';
import ReasonsSection from '../../components/organisms/ReasonsSection.astro';
import ProjectCard from '../../components/molecules/ProjectCard.astro';
import HomePage from '../../pages/index.astro';
import { documentedProjects, siteContent } from '../../lib/core/site-content';
import type { CaseStudy, Project } from '../../types/site';

const FORBIDDEN = [
  'Proyecto de demostración',
  'ficticio',
  'Próximamente',
  'Pendiente de añadir',
  'Pendiente de documentar',
  'Nombre y cargo',
  'hectorcreative.dev/projects/'
];

const CASES = documentedProjects();
const REASONS = siteContent.reasons;
const emptyCase: CaseStudy = {
  problem: null,
  constraints: null,
  discards: null,
  decision: null,
  result: null,
  different: null
};

let container: AstroContainer;
let page: string;

const render = (component: Parameters<AstroContainer['renderToString']>[0], props: Record<string, unknown>) =>
  container.renderToString(component, { props });

beforeAll(async () => {
  container = await AstroContainer.create();
  page = await container.renderToString(HomePage);
});

describe('Placeholders visibles retirados de la página de inicio', () => {
  it('el HTML de / (incluidas las plantillas de CaseWindow) no contiene textos de relleno ni enlaces obsoletos', () => {
    FORBIDDEN.forEach((text) => expect(page).not.toContain(text));
    expect(page).toContain('<template data-case-template="ikni">');
  });

  it('los datos de proyectos no apuntan a hectorcreative.dev/projects/', () => {
    expect(JSON.stringify(siteContent)).not.toContain('hectorcreative.dev/projects/');
    expect(siteContent.projects).toHaveLength(7);
  });

  it('Casos documentados usa el lead acordado y no agrega botones ni enlaces nuevos', () => {
    expect(page).toContain('Seis proyectos reales. Elige uno para leer de qué trata.');
    expect(page).not.toContain('enlaza a su ficha');
  });

  it('Experiencia no pinta el bloque de relleno', () => {
    expect(page).not.toContain('experience-item--placeholder');
    expect((page.match(/class="experience-item"/g) ?? []).length).toBe(siteContent.experiences.length);
  });

  it('la CSS no conserva reglas del relleno retirado', () => {
    const css = ['portfolio/experience.css', 'portfolio/dock-window.css']
      .map((name) => readFileSync(new URL(`../../styles/${name}`, import.meta.url), 'utf8'))
      .join('\n');
    expect(css).not.toContain('experience-item--placeholder');
    expect(css).not.toContain('qa--pending');
  });
});

describe('ReasonsSection', () => {
  it('oculta Testimonios (título incluido) sin citas con texto', async () => {
    const html = await render(ReasonsSection, {
      reasons: REASONS,
      testimonials: [
        { quote: null, name: null, role: null },
        { quote: '   ', name: 'Ana', role: 'CTO' }
      ]
    });
    expect(html).not.toContain('Testimonios');
    expect(html).not.toContain('testimonial');
  });

  it('muestra Testimonios con al menos una cita real y omite las vacías', async () => {
    const html = await render(ReasonsSection, {
      reasons: REASONS,
      testimonials: [
        { quote: null, name: null, role: null },
        { quote: 'Entregó a tiempo.', name: 'Ana', role: 'CTO' }
      ]
    });
    expect(html).toContain('Testimonios');
    expect(html).toContain('Entregó a tiempo.');
    expect(html).toContain('Ana, CTO');
    expect((html.match(/class="testimonial"/g) ?? []).length).toBe(1);
    FORBIDDEN.forEach((text) => expect(html).not.toContain(text));
  });
});

describe('ProjectsSection', () => {
  const fourth: Project = { ...CASES[0], slug: 'cuarto', full: 'Cuarto caso' };

  it('usa una sola columna con tres casos', async () => {
    const html = await render(ProjectsSection, { cases: CASES });
    expect(html).toContain('card-grid card-grid--trabajo"');
    expect(html).not.toContain('card-grid--dual');
    expect((html.match(/card--case/g) ?? []).length).toBe(3);
  });

  it('vuelve a dos columnas con cuatro casos', async () => {
    const html = await render(ProjectsSection, { cases: [...CASES, fourth] });
    expect(html).toContain('card-grid--trabajo card-grid--dual');
    expect((html.match(/card--case/g) ?? []).length).toBe(4);
  });
});

describe('CaseWindow', () => {
  const questions = siteContent.caseQuestions;
  const renderWindow = (study: CaseStudy) =>
    render(CaseWindow, { documentedProjects: [CASES[0]], cases: { [CASES[0].slug]: study }, caseQuestions: questions });

  it('con una sola respuesta limita el bloque a var(--col) y no pinta preguntas vacías', async () => {
    const html = await renderWindow({ ...emptyCase, problem: 'Un problema.' });
    expect(html).toContain('qa-grid qa-grid--single');
    expect((html.match(/class="qa"/g) ?? []).length).toBe(1);
    expect(html).toContain('container--wide');
    FORBIDDEN.forEach((text) => expect(html).not.toContain(text));

    const css = readFileSync(new URL('../../styles/portfolio/dock-window.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.qa-grid--single\s*\{\s*max-width:\s*var\(--col\);\s*\}/);
  });

  it('con dos o más respuestas abre la rejilla sin el tope', async () => {
    const html = await renderWindow({ ...emptyCase, problem: 'Uno.', decision: 'Dos.' });
    expect(html).toContain('class="qa-grid"');
    expect(html).not.toContain('qa-grid--single');
    expect((html.match(/class="qa"/g) ?? []).length).toBe(2);
  });
});

describe('CaseWindow en móvil', () => {
  const css = readFileSync(new URL('../../styles/portfolio/dock-window.css', import.meta.url), 'utf8');
  const rule = (selector: string): string => {
    const match = css.match(new RegExp(`(?:^|\\n)${selector.replace(/[.]/g, '\\.')}\\s*\\{([^}]*)\\}`));
    if (!match) throw new Error(`Sin regla ${selector}`);
    return match[1];
  };

  it('la figura no impone mínimos que la ensanchen más allá de la columna', () => {
    const image = rule('.case__image');
    expect(image).toContain('aspect-ratio: 1024 / 494');
    expect(css).not.toMatch(/\.case__image[^{]*\{[^}]*min-(width|height)/);
  });

  it('las rejillas del caso pueden encoger y las respuestas se adaptan a la columna', () => {
    expect(rule('.case')).toContain('grid-template-columns: minmax(0, 1fr)');
    expect(rule('.case__head')).toContain('grid-template-columns: minmax(0, 1fr)');
    expect(rule('.qa-grid')).toContain('minmax(min(260px, 100%), 1fr)');
  });
});

describe('ProjectCard accesible', () => {
  it('el enlace se nombra con el título visible, una sola vez', async () => {
    const [project] = CASES;
    const html = await render(ProjectCard, { project, class: 'card--case' });
    const id = `card-title-${project.slug}`;
    expect(html).toContain(`aria-labelledby="${id}"`);
    expect(html).toContain(`<h4 class="card__title" id="${id}">`);
    // El gráfico conserva su rol y etiqueta (la animación de entrada lo usa), pero el enlace
    // toma su nombre solo del título.
    expect(html).toContain('role="img"');
  });
});

describe('Copy sin promesas que el contenido no cumple', () => {
  it('la página no promete decisiones, descartes ni restricciones por caso', () => {
    ['qué descarté', 'las restricciones y las decisiones', 'qué haría distinto.'].forEach((text) =>
      expect(page).not.toContain(text)
    );
    expect(page).toContain('Cada caso cuenta el problema que abordé.');
    expect(page).toContain('Cada caso de este sitio expone el problema que abordé.');
  });
});
