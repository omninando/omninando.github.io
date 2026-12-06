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
        Open the keyboard shortcuts drawer in Legora and the first row tells you
        how to open it again: ⌘ /. Linear, Slack and Google Docs make the same
        offer on the same keys. It is a good shortcut on a US keyboard. The
        slash has its own key, unshifted, next to the right Shift, with the
        question mark on top of it, so slash for help and question mark for help
        are one gesture. Every one of those hints was written on a US keyboard.
        Every one of them is a promise: press this key, with this modifier, and
        the drawer opens. This post is about what that promise means on the
        keyboards most of our users and colleagues have.
      </p>
      <h2>Where the slash went</h2>
      <p>
        On a Swedish keyboard, the layout most of our Stockholm colleagues type
        on, the slash is Shift + 7 on the number row. The key sitting where a US
        keyboard has its slash prints a hyphen. A German keyboard agrees on both
        points. On Windows and on a Mac the picture is the same for these keys,
        so a Swedish or German user reading ⌘ / has two ways to obey it, and
        both go wrong. Press the key in the slash position and the browser
        receives ⌘ -, which is zoom out, and the page shrinks before the app
        hears anything. Press the key that types a slash and you are holding ⌘ ⇧
        7, which no hint mentioned. On macOS the browser reports that chord as
        the digit 7, because with ⌘ held it reports the key&apos;s unshifted
        character, so even a matcher looking for the slash character misses it.
      </p>
      <p>
        Brazilian Portuguese splits the other way. The ABNT2 keyboard on Windows
        and Linux has an extra key between the period and the right Shift, and
        that is where the slash lives, unshifted, with the question mark on top.
        The key in the US slash position prints a semicolon. The physical key
        exists, the hint is honest, and a matcher looking for a key named{' '}
        <code>Slash</code> never fires, because the key is named{' '}
        <code>IntlRo</code>. Put the same input source on an Apple keyboard,
        which has no extra key, and the slash moves to Option + Q, on the far
        left of the board.
      </p>
      <p>
        The slash is the clearest case. Brackets, backslash and the apostrophe
        move too; on Swedish and German keyboards the square brackets need AltGr
        on Windows and Option on a Mac. The browser APIs reflect the split
        exactly.{' '}
        <Ext href="https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/key">
          <code>event.key</code>
        </Ext>{' '}
        is the character the layout produced, and{' '}
        <Ext href="https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/code">
          <code>event.code</code>
        </Ext>{' '}
        is the physical position with a US name, so <code>/</code> and{' '}
        <code>Slash</code> are the same thing on one layout and different things
        on most others. Slack&apos;s own{' '}
        <Ext href="https://slack.com/help/articles/201374536-Slack-keyboard-shortcuts">
          shortcut page
        </Ext>{' '}
        concedes this with a footnote: the keys may differ when the keyboard is
        set to a language other than English. A footnote is where the promise
        gets withdrawn, and the people who most need it kept are the ones who
        cannot see the keyboard to work out why.
      </p>
      <SlashPromiseDemo />
      <h2>Who the promise is for</h2>
      <p>
        Most of the world does not type on a US layout, so this is already a
        majority problem. It becomes an accessibility problem when you look at
        who relies on shortcuts.
      </p>
      <p>
        A screen reader user does not glance at the keyboard to find the slash.
        They read the documented shortcut and press the documented key, and when
        the key is in a different place on their layout, nothing tells them why
        the drawer did not open. A switch or dictation user triggers shortcuts
        through software that sends a keystroke by the character&apos;s name,
        and on their layout that character is a different physical key with a
        modifier the app never expected. Someone typing with one hand, or with a
        motor impairment, pays for every extra modifier a hint did not warn them
        about. These are the users who stay on the keyboard because the pointer
        is the hard part, and they are exactly the users a character-shaped hint
        fails.
      </p>
      <p>
        WCAG names part of this in criterion{' '}
        <Ext href="https://www.w3.org/WAI/WCAG21/Understanding/character-key-shortcuts.html">
          2.1.4, Character Key Shortcuts
        </Ext>
        . The rule itself is about single characters. If a letter or punctuation
        mark alone triggers an action, the user needs a way to turn it off,
        remap it, or limit it to focus, because speech input and stray
        keypresses fire it constantly. The guidance behind the criterion says
        the rest: the key combination for a character varies with the layout, so
        a shortcut defined by the character it produces is a different shortcut
        for different people. Layout independence generalises a criterion we
        already have to meet, and meeting it changed how we bind keys.
      </p>
      <h2>What we bind to</h2>
      <p>
        The rule we arrived at is short. A shortcut has to fire from the key its
        hint names, on every layout. That splits keys into two kinds.
      </p>
      <p>
        Letters are bound by the character. ⌘ K means the key with K printed on
        it, wherever the layout put it, so the shortcut follows the letter onto
        AZERTY, QWERTZ and Dvorak, and a user reads the hint and presses what it
        says. The only exception is a layout with no Latin letters at all, where
        we fall back to the position the letter has on a US keyboard.
        Punctuation and digits are bound by position, because a character like{' '}
        <code>/</code> has no stable home across layouts and the browser&apos;s
        position name is the only thing that holds still. Lint carries the
        lesson to the next shortcut: a letter compared to a position name fails,
        and so does a shortcut without a modifier, with the WCAG criterion
        quoted in the message.
      </p>
      <p>
        Binding by position creates a new duty: the hint has to show what the
        user&apos;s keyboard prints at that position, or the promise breaks in
        the other direction. Chromium exposes the{' '}
        <Ext href="https://developer.mozilla.org/en-US/docs/Web/API/Keyboard/getLayoutMap">
          layout map
        </Ext>
        , so where it is available we read the label of the physical key and
        render that in the cap. On a Swedish keyboard the hint for the bracket
        shortcut shows å, because that is the key. Where the map is missing we
        show the US label and fall back to a chord we know is safe. The
        drawer&apos;s own shortcut works the same way: on a layout where the
        slash position prints a hyphen, it offers a chord that stays clear of
        the browser&apos;s zoom, and the hint changes with it.
      </p>
      <BindingDemo />
      <p>
        Sequence shortcuts, the G then A kind, got a setting instead of a guess.
        They are fast for sighted keyboard users and a liability for anyone
        whose assistive technology types letters, so a user can switch them to a
        modifier form, and the drawer re-renders every hint in whichever form is
        active. Each of these decisions came from testing on a keyboard that was
        not a US one. That&apos;s the cheapest advice in this post: before a
        shortcut ships, press it on a Swedish or German layout and read the hint
        back. If the hint and the key disagree, the hint is wrong.
      </p>
      <SequenceDemo />
      <h2>Where the rule lives</h2>
      <p>
        A rule that lives in one feature is a rule the next feature forgets. The
        matcher that applies the letter and position split now sits in the
        design system, next to the component that draws a key cap. The shortcuts
        drawer, the editor&apos;s menus, the review table and Back Office search
        all go through it. The design system&apos;s documentation states the
        promise in one line, so an agent or a colleague building the next
        shortcut reads the constraint before writing the chord.
      </p>
      <p>
        That is the shape I keep coming back to in accessibility work. The hint
        on a key cap looks like decoration. It is a contract with the people who
        cannot see the keyboard, cannot reach a second modifier, or send their
        keystrokes through software. Most of them are typing on a layout the
        contract was never written for. Make the binding follow the key, make
        the hint follow the layout, and test on a keyboard that is not yours. A
        shortcut is a promise about a key. Keep it on every keyboard, or do not
        make it.
      </p>
    </div>
  )
}
