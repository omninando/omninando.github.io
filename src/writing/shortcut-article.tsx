import type { ReactNode } from 'react'
import MarkerLink from '../components/marker-link'
import { BindingDemo, SequenceDemo, SlashPromiseDemo } from './shortcut-demos'

function Ext({ href, children }: { href: string; children: ReactNode }) {
  return (
    <MarkerLink href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </MarkerLink>
  )
}

export function ShortcutPromiseArticle() {
  return (
    <div className="writing-body">
      <p>
        ⌘ / opens the keyboard shortcuts drawer, and the first row of that
        drawer usually is the same chord. On a US keyboard it is a good shortcut. Slash
        has its own key, unshifted, beside the right Shift, and the question
        mark sits on top of it, so slash for help and question mark for help are
        one gesture. The hint is a promise: this modifier, this key, and the
        drawer opens. The promise was written on a US keyboard.
      </p>
      <p>
        Claude, ChatGPT, Linear, Slack, and Google Calendar give <code>/</code>{' '}
        a command of its own. Typing it in a composer opens a menu. Linear and
        Google Calendar use the key to search. Changing the shortcut, where a
        product allows it, leaves the default as slash.
      </p>
      <h2>Where the slash went</h2>
      <p>
        On a Swedish keyboard, slash is Shift + 7. The key in the US slash
        position types a hyphen. A German keyboard agrees, on Windows and on a
        Mac. Someone reading ⌘ / has two ways to follow it, and both fail. The
        key in the slash position sends ⌘ -, and the browser zooms out before
        the app sees the event. The key that types a slash is ⌘ ⇧ 7, which the
        hint never named. On macOS that chord arrives as the digit 7, because
        with ⌘ held the browser reports the key's unshifted character. A matcher
        looking for <code>/</code> misses it.
      </p>
      <p>
        Brazilian Portuguese splits the other way. On ABNT2, Windows and Linux
        put slash on an extra key between the period and the right Shift,
        unshifted, with the question mark above it. The US slash key types a
        semicolon. The hint is honest about the character, and a matcher for a
        key named <code>Slash</code> still never fires, because the key is{' '}
        <code>IntlRo</code>. The same input source on an Apple keyboard has no
        extra key, so slash moves to Option + Q, on the far left.
      </p>
      <p>
        Brackets, backslash, and the apostrophe move too. On Swedish and German
        keyboards the square brackets need AltGr on Windows and Option on a Mac.{' '}
        <Ext href="https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/key">
          <code>event.key</code>
        </Ext>{' '}
        is the character the layout produced.{' '}
        <Ext href="https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code">
          <code>event.code</code>
        </Ext>{' '}
        is the physical key, named as on a US keyboard. <code>/</code> and{' '}
        <code>Slash</code> are the same key on one layout and different keys on
        most others. Slack's{' '}
        <Ext href="https://slack.com/help/articles/201374536-Slack-keyboard-shortcuts">
          shortcut page
        </Ext>{' '}
        puts the caveat in a footnote: the keys may differ when the keyboard is
        not set to English. The footnote is where the promise gets dropped, for
        the people who cannot look down and see which key moved.
      </p>
      <SlashPromiseDemo />
      <h2>Who it fails</h2>
      <p>
        Most keyboards are not US. The miss is sharper for people who stay on
        the keyboard. A screen reader user reads the documented shortcut and
        presses the documented key. When that key sits somewhere else, nothing
        says why the drawer stayed shut. Switch and dictation software send a
        keystroke by the character's name, and on their layout that name is a
        different physical key, often with a modifier the hint left out. Someone
        typing with one hand pays for every one of those modifiers.
      </p>
      <p>
        <Ext href="https://www.w3.org/WAI/WCAG21/Understanding/character-key-shortcuts.html">
          WCAG 2.1.4, Character Key Shortcuts
        </Ext>
        , covers a letter or punctuation mark that fires on its own. The user
        needs a way to turn it off, remap it, or limit it to focus, because
        speech input and stray keys fire it constantly. The understanding
        document adds the layout: the combination for a character changes with
        the keyboard, so a shortcut defined by the character it produces is a
        different shortcut for different people.
      </p>
      <h2>What to bind</h2>
      <p>
        The shortcut has to fire from the key its hint names, on every layout.
      </p>
      <p>
        Letters follow the character. ⌘ K is the key with K printed on it, on
        AZERTY, QWERTZ, and Dvorak. A layout with no Latin letters falls back to
        the US position of that letter. Punctuation and digits follow position.{' '}
        <code>/</code> has no stable home, and <code>event.code</code> is the
        name that holds still. Lint keeps the split: a letter compared to a
        position name fails, and so does a shortcut with no modifier. The
        message quotes 2.1.4.
      </p>
      <p>
        A position binding needs a hint that shows what that key prints. Where
        Chromium's{' '}
        <Ext href="https://developer.mozilla.org/en-US/docs/Web/API/Keyboard/getLayoutMap">
          layout map
        </Ext>{' '}
        is available, the cap shows the glyph on the physical key. On a Swedish
        keyboard the bracket shortcut's hint shows å. Where the map is missing,
        the cap keeps the US label and the chord stays off the browser's zoom.
        The drawer's own shortcut does the same. If the slash position prints a
        hyphen, the chord changes to stay clear of zoom, and the hint changes
        with it.
      </p>
      <BindingDemo />
      <p>
        Sequences, the G then A kind, are how go-to navigation is usually built.
        G, then a letter, jumps to a page. They are fast when you can see the
        keys.{' '}
        <Ext href="https://www.freedomscientific.com/training/jaws/hotkeys/">
          JAWS
        </Ext>{' '}
        already uses those letters. In browse mode G moves to the next graphic,
        so the page and the screen reader are listening for the same key. The
        sequence stays available as a setting. The other setting keeps the
        navigation and adds a modifier to the chord, and every hint in the
        drawer redraws to match. Press the shortcut on a Swedish or German
        layout and read the hint back. If the hint and the key disagree, the
        hint is wrong.
      </p>
      <SequenceDemo />
      <h2>Where it lives</h2>
      <p>
        The letter and position split sits next to the component that draws a
        key cap. The drawer, the menus, and search go through it, and the design
        system states the constraint in one line, so the next shortcut is
        written against it. Bind the key the hint names. Label the cap with what
        that key prints. Try it on a keyboard that is not yours.
      </p>
    </div>
  )
}
