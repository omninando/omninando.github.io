import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react'
import MarkerLink from '../components/marker-link'

function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)')
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function reducedMotionSnapshot() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function frameStyle(width: number, height: number): CSSProperties {
  return { '--figure-ratio': `${width} / ${height}` } as CSSProperties
}

function Clip({
  src,
  alt,
  width,
  height,
}: {
  src: string
  alt: string
  width: number
  height: number
}) {
  const reduce = useSyncExternalStore(
    subscribeReducedMotion,
    reducedMotionSnapshot,
    () => false
  )
  const id = useId()
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (reduce) videoRef.current?.pause()
  }, [reduce])

  function togglePlayback() {
    const video = videoRef.current
    if (!video) return
    if (video.paused) void video.play()
    else video.pause()
  }

  return (
    <div className="writing-clip">
      <video
        id={id}
        ref={videoRef}
        src={src}
        width={width}
        height={height}
        style={frameStyle(width, height)}
        autoPlay={!reduce}
        muted
        loop
        playsInline
        preload="auto"
        aria-label={alt}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        className="writing-clip-control"
        aria-controls={id}
        onClick={togglePlayback}
      >
        {playing ? 'Pause' : 'Play'}
      </button>
    </div>
  )
}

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
  width,
  height,
  caption,
  video = false,
}: {
  src: string
  alt: string
  width: number
  height: number
  caption?: ReactNode
  video?: boolean
}) {
  return (
    <figure className="writing-figure">
      {video ? (
        <Clip src={src} alt={alt} width={width} height={height} />
      ) : (
        <img
          src={src}
          alt={alt}
          width={width}
          height={height}
          style={frameStyle(width, height)}
        />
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
        width={1400}
        height={732}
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
        width={1400}
        height={788}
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
        width={1400}
        height={788}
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
        width={960}
        height={480}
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
        width={1400}
        height={933}
        alt="A traffic light with two red arrows against a dark sunset sky"
        caption={
          <>
            This photo came from{' '}
            <Ext href="http://nevery.deviantart.com/art/Colorblind-62093389">
              here
            </Ext>
            .
          </>
        }
      />
      <p>
        It&apos;s interesting to see people&apos;s reaction when I say I&apos;m
        colorblind. I&apos;m already used to questions like &quot;what color is
        this?&quot;, &quot;how can you see the traffic light?&quot;, or
        &quot;can you see {'{{insert the color}}'}?&quot;. What&apos;s most
        interesting is how alien it seems to people that I don&apos;t perceive
        the world they see the same way they do. The surprise is even greater
        when I say I study and work in design. After all, how can someone who
        doesn&apos;t see colors work with something that depends so much on
        them?
      </p>
      <Figure
        src="/writing/alem-das-cores-problems.png"
        width={550}
        height={400}
        alt="Chart titled Color blind problems: people asking what color this is, color-based games, and traffic lights"
        caption="“Colorblind problems: People asking what color this is; Color-based games; Traffic lights.” Tense."
      />
      <p>
        After talking about it a lot and searching the interwebs, I realized it
        isn&apos;t common knowledge, and most people don&apos;t really know what
        being colorblind means or what it implies. There are plenty of sources
        on color blindness, and even on design that&apos;s accessible to
        colorblind people, but unfortunately this kind of content isn&apos;t
        very common in Portuguese. Through this post and others, I want to
        spread the word about accessibility as a whole, since it isn&apos;t only
        a matter of compliance, but of competitive advantage.
      </p>
      <h2>The world as I see it</h2>
      <p>
        First of all, it isn&apos;t like seeing in black and white or shades of
        gray. Still, though they&apos;re rare, there are people who see no color
        at all. I can see most colors, but only one at a time. The problem shows
        up mainly when colors are grouped together, especially when they have
        similar contrast. The kind of color blindness I have is{' '}
        <Ext href="https://en.wikipedia.org/wiki/Color_blindness#Classification">
          deuteranomaly
        </Ext>
        , the most common, in which the retina&apos;s receptors can&apos;t tell
        shades of green and red apart.
      </p>
      <Figure
        src="/writing/alem-das-cores-balloons.jpg"
        width={690}
        height={330}
        alt="The same house and balloons as seen with normal vision, deuteranopia, and protanopia"
        caption={
          <>
            Yup, the first two photos look the same to me. This image came from{' '}
            <Ext href="http://wearecolorblind.com/article/a-quick-introduction-to-color-blindness/">
              here
            </Ext>
            .
          </>
        }
      />
      <p>
        But how do I know I&apos;m colorblind? It&apos;s simple. You&apos;ve
        surely seen, somewhere, those charts made of colored dots with a number
        formed among them. It&apos;s the{' '}
        <Ext href="https://en.wikipedia.org/wiki/Ishihara_Test">
          Ishihara test
        </Ext>
        , which consists of:
      </p>
      <blockquote>
        <p>
          “a series of{' '}
          <Ext href="https://en.wikipedia.org/wiki/Color">colored</Ext> cards,
          each containing several circles made of colors slightly different from
          the colors of those nearby. Following the same pattern, some circles
          are grouped in the middle of the card so as to display a number that
          will only be visible to people who have normal{' '}
          <Ext href="https://en.wikipedia.org/wiki/Visual_perception">
            vision
          </Ext>
          .”
        </p>
      </blockquote>
      <Figure
        src="/writing/alem-das-cores-ishihara.png"
        width={600}
        height={600}
        alt="Ishihara color plate made of orange and green dots"
        caption={
          <>
            People with normal vision should clearly see the number “74”. People
            with some degree of color blindness may see the number “21”, or may
            not see a number at all. This photo came from{' '}
            <Ext href="https://en.wikipedia.org/wiki/Color_blindness#Classification">
              here
            </Ext>
            .
          </>
        }
      />
      <h2>But what does that mean?</h2>
      <p>
        A lot. It means that everything I consume and use visually, whether on
        TV, in print, or online, is affected. When what I see is based only on
        color, most or all of the meaning is lost on me. If the color
        combinations aren&apos;t made very carefully, the message isn&apos;t
        conveyed clearly, or isn&apos;t conveyed at all.
      </p>
      <Figure
        src="/writing/alem-das-cores-fry.jpg"
        width={604}
        height={453}
        alt="Futurama still captioned not sure if mistake or doesn’t know the truth because color-blind"
        caption="Me, whenever I see something based only on color. “Not sure if mistake or doesn’t know the truth, because colorblind”"
      />
      <h2>How to see without the colors</h2>
      <p>
        When we want to take in some content or use a tool, we colorblind people
        need something natural and unobtrusive that helps with color, like
        symbols and patterns. When that isn&apos;t possible, the colors need
        different contrasts. To illustrate what I mean, there&apos;s the
        excellent work of <Ext href="http://www.trello.com">Trello</Ext>, a
        task-organization tool that has a colorblind mode and shows, among other
        things, patterns backing up the label colors.
      </p>
      <Figure
        src="/writing/alem-das-cores-trello.png"
        width={1080}
        height={629}
        alt="Trello labels as solid colors, and the same labels with patterns in color blind friendly mode"
        caption="Trello’s solution for making labels accessible to colorblind people"
      />
      <p>
        Another magnificent example is{' '}
        <Ext href="http://weplaydots.com/twodots.html">Two Dots</Ext>, a game
        about connecting dots of the same color that also has a colorblind mode.
        I&apos;m an unconditional fan, especially for its care with design and
        accessibility.
      </p>
      <Figure
        src="/writing/alem-das-cores-two-dots.png"
        width={1080}
        height={776}
        alt="Two Dots board in color, and the same board with symbols added for color blind mode"
        caption="Two Dots helps tell the dots apart with symbols"
      />
      <h2>Okay, but why does all this matter?</h2>
      <p>
        Because I want to make the world a more accessible place, and getting
        people to know more about this subject is a great start. Even if people
        with color blindness and other kinds of limitation are a small share of
        the population, it&apos;s essential to think of accessibility as a form
        of inclusion and, why not, a competitive advantage. If we carry that
        idea into all of our projects, it becomes something natural, not an
        obligation to tick a box. We&apos;ll make more things everyone can enjoy
        equally, and the user experience will be much better.
      </p>
      <p>
        I&apos;ll share more about my experiences as a colorblind person, and
        other subjects related to design and accessibility,{' '}
        <Ext href="http://medium.com/além-das-cores">here</Ext>. Want to get in
        touch? Find me on{' '}
        <Ext href="http://facebook.com/nandoacoelho">Facebook</Ext> or send a{' '}
        <Ext href="http://twitter.com/nandoacoelho">tweet</Ext>!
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
