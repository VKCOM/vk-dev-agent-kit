# Running interface

Read section 3 of the [rules](https://dev.vk.ru/en/mini-apps-rules).
Review the production build in a browser: CSS and component existence do not
replace screen inspection. Record size, platform, theme, input method, user state,
and data. Use the project's existing browser tool.

## Check action accessibility

- Perform ordinary clicks, taps, keystrokes, or gestures through the rendered UI.
  Forced clicks (`force`), `dispatchEvent`, and direct handler calls can diagnose
  logic but do not establish UI accessibility: they may bypass an overlay or
  visibility check.
- After closing a dialog, receiving a result, canceling, or going back, perform
  the next main action and check its visible result. A disappearing dialog alone
  does not prove an invisible layer or input lock no longer interferes.
- For dismissible dialogs, check that a clear close or back action stays visible
  and usable on small screens and with long content, without scrolling to the
  end. Assess access to dismissal; a specific close icon is not required.
- For touch and gestures, test that input path. Mouse movement does not test touch
  handlers; a narrow viewport does not establish tapping. Distinguish mouse,
  keyboard, touch emulation, and a physical device in a specific client in reports.
- Wait for observable readiness/results with bounded time. Check normal application
  animations. Mark additional pauses or disabling animation to bypass failures as
  diagnosis. On an unexpected failure, preserve the first failed run, log, and
  screen; one successful retry does not establish stability.

Use domain-skill Bridge/backend mocks at the external boundary. Check the user
action and its result through UI. Input emulation does not replace native-client testing.

## Review the scenario and design intent

Walk the main flow and assess how well the interface supports it. Layout, copy,
controls, and visual design must have a clear role in the user's task, mechanics,
or atmosphere. Verify this in use; the author's explanation alone is insufficient.

Check the layout in each state, including after the main action starts.
The main activity should determine space and visual priority. Flag promotional
copy, decorative blocks, or secondary features that displace it without a clear
scenario benefit: reduced room for controls, reading, or decisions, or unnecessary
scrolling caused by the surrounding shell. Judge unconventional layouts by their
benefit in use.

Highlight these problems:

- Overload: menus, instructions, offers, and extra features compete with the main
  activity and obscure the next step.
- Unjustified duplication: actions, blocks, or copy repeat without helping the
  flow, different input methods, or accessibility.
- Unclear controls: icons, labels, and hints suggest actions that do not match
  actual behavior. Try the suggested keys or gestures and record mismatches.
- Unnecessary elements: technical status, boilerplate copy, and decorative blocks
  take attention without a clear user or expressive purpose.
- Incoherent design: composition and visual choices hinder understanding, conflict
  with the concept, or undermine the interface's consistency.
- For games, underdeveloped gameplay: goals, learning, the game loop, and evolving experience
  are claimed in text but not observable in play. Follow the
  [game experience checks](games.md); extra mechanics and counters alone do not
  resolve the problem.

For each finding, show the screen or step, observed problem, user impact, and a
concrete improvement. Preserve the user's concept: unusual composition,
single-screen layouts, and repetition are valid when they support the flow and
remain understandable in use.

For publication quality, check applicable provisions of 3.4 and 4.1.6, and, for games, 4.2.4–4.2.5
in the current [Russian rules](https://dev.vk.ru/ru/mini-apps-rules); translations
may lag. Separate documented violations, moderator feedback on this build, and
quality recommendations. Do not infer the product's origin from appearance.
Under 4.1.6.2, an appearance of being entirely AI-generated is an explicit ground
for possible publication refusal. Describe observed signs, shortcomings, and
publication risk without presenting suspected AI use as an established fact.
Report unresolved moderator feedback as a publication risk to address or clarify;
do not turn individual comments into universal layout or style bans.

## Follow screens and states

Check startup, tutorials, main features, menus, settings, support, ad/purchase
offers, and conditional profile features. For data screens, check loading, empty,
error, retry, and success states. For forms, check input, keyboard, validation,
and text preservation after errors. Refusal, skip, and close must work.

Follow the support contact path as an ordinary player. Prefer a VK/OK community
with messaging enabled; email, phone, messengers, or other working contacts may
also suit the audience. Assess registration effort, ease of contacting support,
and a private channel for payment details. Recommend
channel improvements based on user convenience; assess mandatory support
availability against the applicable product rules.

Trigger a failure during an action. Before changing screens, verify that the user
can see the error and understand how to continue. Text in the DOM does not prove visibility.

| Rules section | How to check |
| --- | --- |
| 3.1. Copy | Open all main and refusal states. Check Russian translation, errors, labels, and instructions. For multiple languages, compare `vk_language` with UI language and Russian fallback. A library's locale does not translate custom copy. |
| 3.2. Responsiveness | Check every screen and state, including menus and dialogs, at constrained widths and heights in the target container. Required content and controls must remain accessible; verify that intended scrolling actually works. Check proportions and readability; system buttons, safe areas, and keyboard must not cover actions. A standalone tab does not verify embedding, and a viewport does not reproduce a native client. |
| 3.3. VKUI | If used, establish its version and compare components with [VKUI documentation](https://vkui.io/). Check types, labels, spacing, and button consistency. For Canvas games, review their own UI without requiring VKUI. |
| 3.4. UX | For each action, compare its label, visible feedback, and result. Check consistent style, discoverable controls, clear errors, and free refusal. Show errors and confirmations in the app UI; find browser `alert/confirm` and check reachable calls. |
| 3.5. Loading and placeholders | Trigger empty responses, slow loading, and network errors. Check indicators, clear outcomes, and the ability to continue. Loaders must not hang indefinitely; UI must not claim saving or purchase completion before confirmation. |
| 3.6. Design | Compare title, description, icons, and banners with actual features and app style. Check imitation of official VK, other apps, notifications, or approval status. Without dashboard materials, limit conclusions to what is actually visible. |

If dark mode is supported, check custom colors, text, icons, dialogs, loaders,
and errors too. A theme provider alone is insufficient. If absent, do not require
adding it solely for the review; compare the selected scheme with the client.

For graphics, check target sizes and pixel density, canvas scaling, asset sharpness,
proportions, and consistent fonts/icons. Distinguish intentional pixel art from
accidentally stretched sprites. In games, check system emoji used instead of main
UI icons; an image containing emoji and a system character are different cases.
Do not present familiar design-guide dimensions as VK requirements without a source.

For ads, separately check visible geometry, spacing, and overlaps under 5.1.
Mocking a successful Bridge response does not draw a real banner or check its UI.
On permission/social/payment refusal, check preservation of data and the main feature.

Capture the reviewed build after the flow's final action and open the image.
Compare visible elements, state, and result with the check's claim.
Support findings with screens and steps; cite the rule and effect on the action.
Suggest a concrete fix, such as restoring access to an obscured button.
A preference for another style, engine, or library alone is not a violation.
