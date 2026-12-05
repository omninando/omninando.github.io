import type { ReactNode } from 'react'
import MarkerLink from '../components/marker-link'

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <MarkerLink href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </MarkerLink>
  )
}

function Figure({
  src,
  alt,
  caption,
  video = false,
}: {
  src: string
  alt: string
  caption?: ReactNode
  video?: boolean
}) {
  return (
    <figure className="writing-figure">
      {video ? (
        <video src={src} autoPlay muted loop playsInline aria-label={alt} />
      ) : (
        <img src={src} alt={alt} />
      )}
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  )
}

export function DesignSystemArticle() {
  return (
    <div className="writing-body">
      <Figure
        src="/writing/design-system-cover.jpg"
        alt="Cover for Design System Documentation at Scale, showing the Echo documentation site"
      />
      <p>
        In today’s fast-paced development environment, maintaining up-to-date
        design system documentation while minimizing maintenance overhead
        presents a significant challenge. At Typeform, we’ve developed an
        innovative approach that leverages AI tools and Notion as a headless
        CMS, and automated workflows to ensure our documentation remains current
        with minimal manual intervention.
      </p>
      <h2>The challenge</h2>
      <p>
        Design systems are living entities that constantly evolve. As
        components, patterns, and guidelines change, documentation must keep
        pace. The biggest challenge was having information scattered across
        multiple platforms. We had Figma for design specs, Notion for
        guidelines, and Storybook for code examples, with frequent
        inconsistencies between them. Developers would see one implementation in
        Storybook that didn’t match what designers had documented in Figma,
        while separate guidelines existed in Notion documents. This
        fragmentation created confusion, slowed development, and led to
        implementation errors as team members struggled to identify the single
        source of truth for any given component or pattern.
      </p>
      <p>
        Additionally, documentation often becomes siloed in design tools, making
        it inaccessible to developers who need it most. The distance between
        Figma documentation and developer-consumed resources creates a
        communication gap that slows development and introduces inconsistencies.
        Organizations also face high maintenance costs for custom documentation
        sites, while contribution friction discourages team members from making
        regular updates to keep documentation current.
      </p>
      <h2>Our architecture: Monorepo approach</h2>
      <h3>Packages</h3>
      <p>
        We have 3 core packages in our design system: UI components which
        contains our React components. Design tokens, which contains our
        primitives for color, spacing and typography, and Assets which contains
        our icons, illustrations and other visual elements. These packages also
        encompass animations with standardized motion patterns and transitions,
        code snippet examples consumed by multiple applications, and a Notion
        API Client that fetches and transforms documentation content.
      </p>
      <h3>Applications</h3>
      <p>
        Within the monorepo, we maintain a documentation website built with
        Docusaurus for comprehensive documentation, a Sandbox environment
        serving as an interactive playground for component experimentation, and
        an MCP Server providing AI-powered assistance for engineers and
        designers.
      </p>
      <h2>How the system works</h2>
      <h3>Notion as a Content Management System</h3>
      <p>
        We built a system that democratizes contribution to a bespoke
        implementation of our documentation website while simultaneously feeding
        critical design system resources to our Model Context Protocol server.
        At the core of this approach is Notion, which serves as an accessible
        content management system where anyone on the team can contribute
        documentation using a familiar interface. Since our company already
        extensively uses Notion on a daily basis, it was only natural to
        leverage it for our documentation needs. This approach lowered the
        barrier of entry significantly, as we already had the Notion API setup
        in place. The API enables us to programmatically fetch and transform
        this content into markdown, which then flows to multiple destinations
        within our monorepo.
      </p>
      <Figure
        src="/writing/design-system-architecture.png"
        alt="Diagram of Notion feeding Echo’s documentation site, MDX pages, and the component library"
      />
      <h3>Leveraging Notion databases for rich metadata</h3>
      <p>
        The power of this approach became particularly evident through our use
        of Notion’s database page type. By structuring component documentation
        as database entries with rich metadata, we created a system that is both
        easy to update and remarkably information-dense. Each database row can
        contain API reference links, component status indicators, page
        thumbnails, and recursive database relationships that link related
        components and patterns. This structure allows us to generate
        comprehensive, interconnected documentation while maintaining it through
        a simple, familiar interface that requires no technical knowledge to
        update.
      </p>
      <Figure
        src="/writing/design-system-notion.png"
        alt="A Notion database entry for the Button component, and the documentation page generated from it"
      />
      <h3>Documentation website with Docusaurus</h3>
      <p>
        The documentation website itself is built with Docusaurus, providing the
        flexibility needed for a fully branded and customized experience.
        Despite requiring more maintenance than simpler solutions, Docusaurus
        gives us powerful MDX support for interactive documentation, built-in
        versioning to track design system evolution, and comprehensive search
        capabilities. The transformation pipeline converts Notion content into
        the markdown and MDX formats that Docusaurus consumes, handling
        everything from simple text blocks to complex code examples and
        interactive demos.
      </p>
      <h2>Automated publishing pipeline</h2>
      <p>
        This architecture enables the production website to be updated without
        writing a single line of code. A GitHub Actions automation runs weekly
        and can also be triggered manually, fetching updated content from Notion
        and opening a pull request with the latest changes. Each PR requires
        review from both an engineer and a designer, maintaining quality
        standards while allowing anyone on the team to contribute documentation
        updates through Notion alone.
      </p>
      <h3>AI-Powered assistance via MCP</h3>
      <p>
        The same content pipeline that feeds our documentation website also
        powers our Model Context Protocol server. The MCP server consumes
        multiple resources from the monorepo: the markdown documentation
        generated from the Notion API, our library of design tokens containing
        variables for colors, spacing, and typography, and the shared code
        snippets that demonstrate real-world usage patterns. This unified
        approach means the AI-powered assistant has access to the same
        documentation, tokens, and examples that developers and designers use,
        enabling it to provide contextual guidance, suggest appropriate
        components based on requirements, and highlight accessibility
        considerations during development.
      </p>
      <h2>Shared code snippets</h2>
      <p>
        A critical aspect of our documentation strategy is a package that
        maintains a single source of truth for code snippets. By consuming this
        package across the documentation site, sandbox environment, and MCP
        server, we ensure consistency across all platforms while providing
        realistic implementation patterns for developers and training data for
        the AI-powered assistant. To illustrate that, our component pages
        feature an interactive playground with editable code examples that can
        be modified in real-time and seamlessly transferred to our sandbox for
        further experimentation, debugging, and implementation of new features
        in an isolated environment.
      </p>
      <Figure
        src="/writing/design-system-playground.mp4"
        video
        alt="Echo component page with a live button preview and editable example code"
      />
      <h2>Benefits realized</h2>
      <p>
        This architecture has delivered several key advantages across the
        organization. Designers benefit from a simplified contribution process
        through the familiar Notion interface, spending less time maintaining
        documentation and more time on design work. Developers gain access to
        always-current documentation through multiple channels, with AI-assisted
        implementation reducing development time and consistent examples
        demonstrating best practices. The organization as a whole experiences
        higher adoption rates of design system components, improved product
        consistency, reduced design debt through better documentation, and lower
        maintenance costs despite the sophisticated documentation system.
      </p>
      <h2>Challenges and lessons learned</h2>
      <h3>Technical hurdles</h3>
      <p>
        While our approach has been largely successful, we encountered several
        technical challenges. We needed to adapt how Notion routes between pages
        to match Docusaurus’s static site routing structure to maintain parity
        and minimize changes to how team members author content in Notion.
        Additionally, we implemented a careful fetching strategy to avoid being
        rate-limited by Notion’s API infrastructure.
      </p>
      <h3>Documentation segmentation</h3>
      <p>
        Another challenge was determining which content to write in markdown
        versus which to render as React components for specialized visuals.
        Styled markdown has limitations when presenting complex interactive
        examples and custom UI patterns. For instance, our design tokens — while
        displayed in table format — required rendering complex elements after
        being consumed by the tokens package.
      </p>
      <h3>Future improvements</h3>
      <p>
        We continue to refine our documentation pipeline with plans to implement
        real-time updates for critical documentation changes and expand MCP
        capabilities to include code generation from design specs. We’re also
        looking at adding usage analytics to identify documentation gaps and
        introduce interactive tutorials generated from documentation content.
      </p>
      <p>
        By combining Notion’s user-friendly interface, automated transformation
        pipelines, and AI-powered assistance, we’ve created a documentation
        system that scales with our design system while minimizing overhead
        maintenance. By creating a custom, streamlined design system
        documentation solution, we’ve already seen a big uptick in UI
        consistency and less back and forth between designers and engineers.
      </p>
      <p>
        Design system documentation is always a challenge to keep up to date and
        relevant. By investing in a, on one hand custom, but at the same time
        automated solution where anyone can contribute all whilst baking in AI
        and MCP functionality, we can ensure Echo is truly setup for the future.
      </p>
    </div>
  )
}

export function AlemDasCoresArticle() {
  return (
    <div className="writing-body">
      <Figure
        src="/writing/alem-das-cores-cover.jpg"
        alt="A traffic light with two red arrows against a dark sunset sky"
        caption={
          <>
            Essa foto veio{' '}
            <Ext href="http://nevery.deviantart.com/art/Colorblind-62093389">
              daqui
            </Ext>
            .
          </>
        }
      />
      <p>
        É interessante ver a reação das pessoas quando digo que sou daltônico.
        Eu já estou acostumado com perguntas como &quot;que cor é essa?&quot;,
        &quot;como você consegue ver o semáforo?&quot;, ou &quot;você consegue
        ver {'{{insira a cor}}'}?&quot;. O mais interessante é como parece tão
        alienígena para as pessoas, saberem que eu não tenho a mesma percepção
        que elas sobre o mundo que vêem. O espanto é ainda maior quando digo que
        estudo/trabalho com Design. Afinal, como pode alguém que não vê cores
        trabalhar com algo que depende tanto destas?
      </p>
      <Figure
        src="/writing/alem-das-cores-problems.png"
        alt="Chart titled Color blind problems: people asking what color this is, color-based games, and traffic lights"
        caption="“Problemas de daltonico: Pessoas perguntando que cor é essa; Jogos baseados em cores; Semáforos.” Tenso."
      />
      <p>
        Conversando muito e procurando nas interwebs sobre o assunto, percebi
        que não é um assunto de conhecimento geral e a maior parte das pessoas
        não sabe muito bem o que significa ou no que implica ser daltônico. De
        fato existem várias fontes sobre Daltonismo ou mesmo Design acessível
        para daltônicos, porém, infelizmente não é muito comum este tipo de
        conteúdo em português. Quero, por meio deste e outros posts, tentar
        disseminar mais sobre acessibilidade como um todo, já que não é apenas
        uma questão de adequação e sim de vantagem competitiva.
      </p>
      <h2>O mundo como eu vejo</h2>
      <p>
        Primeiro de tudo, não é como ver em preto e branco ou escalas de cinza,
        entretanto, apesar de raros, existem casos de pessoas não vêem cor
        alguma. Eu consigo ver a maior parte das cores, porém apenas
        individualmente. O problema se dá principalmente em agrupamento de
        cores, ainda mais se essas possuem o contraste semelhante. O tipo de
        Daltonismo que possuo é a{' '}
        <Ext href="https://en.wikipedia.org/wiki/Color_blindness#Classification">
          Deuteranomalia
        </Ext>
        , a mais comum, nos quais os tons de verde e vermelho não conseguem ser
        diferenciados pelos receptores da retina.
      </p>
      <Figure
        src="/writing/alem-das-cores-balloons.jpg"
        alt="The same house and balloons as seen with normal vision, deuteranopia, and protanopia"
        caption={
          <>
            Yup, as duas primeiras fotos são iguais pra mim. Essa imagem veio{' '}
            <Ext href="http://wearecolorblind.com/article/a-quick-introduction-to-color-blindness/">
              daqui
            </Ext>
            .
          </>
        }
      />
      <p>
        Mas como eu sei que sou daltônico? É simples. Você com certeza já viu em
        algum lugar, aqueles quadros com várias bolinhas coloridas com um
        numeral formado entre estas bolinhas. É o{' '}
        <Ext href="https://en.wikipedia.org/wiki/Ishihara_Test">
          Teste de Ishihara
        </Ext>{' '}
        no qual consiste em:
      </p>
      <blockquote>
        <p>
          “uma série de cartões{' '}
          <Ext href="https://pt.wikipedia.org/wiki/Cor">coloridos</Ext>, cada um
          contendo vários círculos feitos de cores ligeiramente diferentes das
          cores daqueles situados nas proximidades. Seguindo o mesmo padrão,
          alguns círculos estão agrupados no meio do cartão de forma a exibir um
          número que somente será visível pelas pessoas que possuirem{' '}
          <Ext href="https://pt.wikipedia.org/wiki/Vis%C3%A3o">visão</Ext>{' '}
          normal.”
        </p>
      </blockquote>
      <Figure
        src="/writing/alem-das-cores-ishihara.png"
        alt="Ishihara color plate made of orange and green dots"
        caption={
          <>
            Pessoas com visão normal devem ver claramente o numeral “74”.
            Indivíduos com algum nivel de daltonismo podem ver o numero “21” ou
            podem não ver numero algum. Essa foto veio{' '}
            <Ext href="https://en.wikipedia.org/wiki/Color_blindness#Classification">
              daqui
            </Ext>
            .
          </>
        }
      />
      <h2>Mas o que isso significa?</h2>
      <p>
        Muita coisa. Significa que tudo que consumo e faço uso visualmente, seja
        na TV, impresso ou online é afetado. Quando o que vejo é baseado
        unicamente em cores, perde-se grande parte ou todo do sentido pra mim.
        Se as combinações de cores não forem feitas com muito cuidado a mensagem
        não é transmitida com clareza, ou não transmitida at all.
      </p>
      <Figure
        src="/writing/alem-das-cores-fry.jpg"
        alt="Futurama still captioned not sure if mistake or doesn’t know the truth because color-blind"
        caption="Eu, sempre que vejo algo baseado somente em cores. “Não tenho certeza se erro ou não sabe a verdade, porque daltônico”"
      />
      <h2>Como ver sem as cores</h2>
      <p>
        Quando queremos consumir conteúdo ou fazer uso de uma ferramenta nós
        daltônicos precisamos de algo natural e não intrusivo que auxilie o uso
        das cores, como símbolos e padrões. Se isso não for possível, é
        necessário utilizar cores com contrastes diferentes. Para ilustrar o que
        quero dizer, temos o excelente trabalho do{' '}
        <Ext href="http://www.trello.com">Trello</Ext>, ferramenta de
        organização de tarefas, que possui modo daltônico e exibe, entre outras
        coisas, padrões auxiliando as cores das labels.
      </p>
      <Figure
        src="/writing/alem-das-cores-trello.png"
        alt="Trello labels as solid colors, and the same labels with patterns in color blind friendly mode"
        caption="Solução do Trello para tornar as labels acessíveis a daltonicos"
      />
      <p>
        Outro exemplo magnífico é{' '}
        <Ext href="http://weplaydots.com/twodots.html">Two Dots</Ext>, um jogo
        focado em fazer conexões com pontos de mesma cor que também tem um modo
        daltônico. Sou fã incondicional, especialmente por seu esmero com Design
        e Acessibilidade.
      </p>
      <Figure
        src="/writing/alem-das-cores-two-dots.png"
        alt="Two Dots board in color, and the same board with symbols added for color blind mode"
        caption="O Two Dots auxilia a identificaçao dos pontos com simbolos"
      />
      <h2>Bom, mas porque isso tudo importa?</h2>
      <p>
        Porque quero fazer do mundo um lugar mais acessível e fazer as pessoas
        conhecerem mais sobre esse assunto é um ótimo início. Mesmo que pessoas
        com daltonismo e outros tipos de limitação representem uma pequena
        parcela da população, é fundamental pensar em acessibilidade como forma
        de inclusão e, porque não, vantagem competitiva. Se tivermos essa
        concepção em todos os nossos projetos, será algo natural e não aquela
        obrigação de cumprir tabela. Faremos mais coisas em que todos possam
        usufruir igualmente, resultando numa experiência de usuário muito
        melhor.
      </p>
      <p>
        Eu compartilharei mais sobre minhas experiências como daltônico e outros
        assuntos relacionados a Design e Acessibilidade{' '}
        <Ext href="http://medium.com/além-das-cores">aqui</Ext>. Quer entrar em
        contato? Fale no{' '}
        <Ext href="http://facebook.com/nandoacoelho">Feice</Ext> ou mande um{' '}
        <Ext href="http://twitter.com/nandoacoelho">tuíte</Ext>!
      </p>
    </div>
  )
}

export function ArticleBody({ slug }: { slug: string }) {
  if (slug === 'design-system-documentation-at-scale') {
    return <DesignSystemArticle />
  }
  if (slug === 'alem-das-cores') return <AlemDasCoresArticle />
  return null
}
