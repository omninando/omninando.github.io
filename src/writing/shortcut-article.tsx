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
        <code>⌘ /</code> opens the keyboard shortcuts drawer, and the first row
        of that drawer usually is the same chord. On a US keyboard that is a
        good shortcut. Slash has its own key, unshifted, beside the right Shift,
        and the question mark sits on top of it. Slash for help and question
        mark for help are the same move. The hint says hold this modifier and
        press this key, and the drawer opens. It assumes a US keyboard.
      </p>
      <p>
        Claude, ChatGPT, Linear, Slack, and Google Calendar all give{' '}
        <code>/</code> its own command. Type it in the composer and a menu
        opens. Linear and Google Calendar also use that key to search. Some of
        them let you change the shortcut. The one they ship is still slash.
      </p>
      <h2>You look for slash and the key types something else</h2>
      <p>
        On a Swedish keyboard, slash is <code>Shift + 7</code>. The key in the
        US slash spot types a hyphen. German keyboards do the same, on Windows
        and on a Mac. You read <code>⌘ /</code> and try it two ways. Both fail.
        The key in the slash spot sends <code>⌘ -</code>, and the browser zooms
        out before the app ever sees it. The key that actually types a slash is{' '}
        <code>⌘ ⇧ 7</code>. The hint never said that. On a Mac that chord shows
        up as the digit 7, because with ⌘ held the browser reports the unshifted
        character. A check for <code>/</code> misses it.
      </p>
      <p>
        Brazilian Portuguese goes the other way. On ABNT2, Windows and Linux put
        slash on an extra key between the period and the right Shift. No shift,
        question mark above it. The US slash key types a semicolon. The hint is
        right about the character. A check for a key named <code>Slash</code>{' '}
        still never fires, because that key is <code>IntlRo</code>. Same layout
        on an Apple keyboard, no extra key, so slash moves to{' '}
        <code>Option + Q</code>, over on the far left.
      </p>
      <p>
        Brackets, backslash, and the apostrophe move too. On Swedish and German
        keyboards the square brackets need AltGr on Windows and Option on a Mac.{' '}
        <Ext href="https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/key">
          <code>event.key</code>
        </Ext>{' '}
        is the character you got.{' '}
        <Ext href="https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code">
          <code>event.code</code>
        </Ext>{' '}
        is the physical key, named like a US keyboard. <code>/</code> and{' '}
        <code>Slash</code> are the same key on one layout and different keys on
        most of the others. Slack's{' '}
        <Ext href="https://slack.com/help/articles/201374536-Slack-keyboard-shortcuts">
          shortcut page
        </Ext>{' '}
        sticks the warning in a footnote. The keys may differ when the keyboard
        is not set to English. Easy to miss if you cannot look down and see
        which key moved.
      </p>
      <SlashPromiseDemo />
      <h2>This is fine until it is not your keyboard</h2>
      <p>
        Most keyboards are not US. It is worse if you stay on the keyboard. A
        screen reader user reads the shortcut and presses the key it names. If
        that key is somewhere else, nothing says why the drawer stayed shut.
        Switch and dictation send a key by the character's name. On their layout
        that name is a different physical key, often with a modifier the hint
        left out. Type with one hand and every extra modifier costs you.
      </p>
      <p>
        <Ext href="https://www.w3.org/WAI/WCAG21/Understanding/character-key-shortcuts.html">
          WCAG 2.1.4, Character Key Shortcuts
        </Ext>{' '}
        is about a letter or a punctuation mark that fires on its own. People
        need a way to turn it off, remap it, or limit it to when that control is
        focused. Speech input and stray keys hit it all the time. The notes also
        say the combo for a character changes with the keyboard. Tie the
        shortcut to the character, and it is a different shortcut for different
        people.
      </p>
      <h2>Bind the letter to the glyph, and slash to the spot</h2>
      <p>
        The shortcut has to fire from the key the hint names, on every layout.
      </p>
      <p>
        Letters follow the character. <code>⌘ K</code> is the key with K printed
        on it, on AZERTY, QWERTZ, and Dvorak. A layout with no Latin letters
        uses the US spot for that letter. Punctuation and digits follow
        position. <code>/</code> has no stable home, so <code>event.code</code>{' '}
        is the name you keep. Lint fails a letter checked against a position
        name, and a shortcut with no modifier. The message quotes 2.1.4.
      </p>
      <p>
        If you bind a position, the hint has to show what that key prints. Where
        Chromium's{' '}
        <Ext href="https://developer.mozilla.org/en-US/docs/Web/API/Keyboard/getLayoutMap">
          layout map
        </Ext>{' '}
        exists, the cap shows the glyph on that physical key. On a Swedish
        keyboard the bracket shortcut's hint shows å. If there is no map, the
        cap keeps the US label and the chord stays off the browser's zoom. The
        drawer's own shortcut does the same. If the slash position prints a
        hyphen, the chord changes so it does not zoom, and the hint changes with
        it.
      </p>
      <BindingDemo />
      <h2>If you want to be future proof, ask the browser</h2>
      <p>
        A list of layouts gets old the day a new keyboard ships. Chrome already
        has the{' '}
        <Ext href="https://developer.mozilla.org/en-US/docs/Web/API/Keyboard_API">
          Keyboard API
        </Ext>
        . Ask it for the layout map, and each physical key comes back with the
        glyph it prints. The hint uses that glyph. You do not add a row for a
        keyboard you have never seen. Chrome also says when the layout changes.
        Ask again, and the hint follows the keyboard they just switched to.
      </p>
      <p>
        Where the API is not there yet, keep the US label, and keep the chord
        off zoom.
      </p>
      <p>
        <code>G, then a letter</code>, is the usual go-to shortcut.{' '}
        <code>G then A</code> jumps to a page. Fast, if you can see the keys.{' '}
        <Ext href="https://www.freedomscientific.com/training/jaws/hotkeys/">
          JAWS
        </Ext>{' '}
        already uses those letters. In browse mode G moves to the next graphic,
        so the page and the screen reader are both waiting on the same key.
        Leave the sequence as a setting. The other setting keeps the navigation
        and adds a modifier to the chord. Every hint in the drawer redraws to
        match. Try it on a Swedish or German layout and read the hint back. If
        the hint and the key disagree, the hint is wrong.
      </p>
      <SequenceDemo />
      <h2>Closing thoughts</h2>
      <p>
        The rule sits next to the code that draws a key cap, so the drawer, the
        menus, and search all follow it. Letters go with the glyph. Slash goes
        with the spot. The design system says that in one line, and the next
        shortcut has to do the same. Bind the key the hint names, and label the
        cap with what that key prints. Then try it on a keyboard that is not
        yours.
      </p>
      <p>
        Slash feels obvious. So does <code>G then a letter</code>. Sure, on a US
        keyboard, with no screen reader in the way. That is the trap. If the
        hint only works on your keyboard, the shortcut is wrong.
      </p>
    </div>
  )
}
