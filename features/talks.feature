Feature: Talks page
  Every talk is a group listing each time it was given, with an anchor per
  talk and per session. Without JavaScript, every session is on the page.
  With it, a menu folds the sessions under their talk and follows the one read
  in the block that scrolls beside it on a desktop; a phone shows one session
  at a time, to swipe.

  Scenario Outline: Browse the talks
    When I open "<path>"
    Then the main heading is "<heading>"
    And the page has a link "<sessionize>" to "https://sessionize.com/julien-gaudet/"
    And the page has no accessibility violations

    Examples:
      | path            | heading     | sessionize         |
      | /fr/conferences | Conférences | Profil Sessionize  |
      | /en/talks       | Talks       | Sessionize profile |

  Scenario: A talk given several times is a single group
    Given the viewport is 375 pixels wide
    When I open "/fr/conferences"
    Then the talk "concevons-nous-toujours-des-applications-pour-les-humains" lists 5 sessions
    And the page has exactly one group for that talk

  Scenario Outline: Share a direct link to a session at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/conferences#devlille-2026"
    Then the session "devlille-2026" is in view
    And the session "devlille-2026" has a link "Voir le replay" to "https://www.youtube.com/watch?v=eiWp1WDnSto&t=11s"

    Examples:
      | width |
      | 375   |
      | 1440  |

  Scenario: Talk photos stay out of the gallery
    When I open "/fr/photo"
    Then no image comes from "/conferences/"

  Scenario: The language of a session is shown only when it differs from the page
    Given the viewport is 375 pixels wide
    When I open "/en/talks"
    Then the page does not contain "In English"
    When I open "/fr/conferences"
    Then the session "axa-summit-barcelona-2024" shows "En anglais"

  Scenario: The talks without JavaScript
    Then without JavaScript "/fr/conferences" lists 8 entries and no button "Session suivante"

  Scenario: Pick a session under its talk
    When I open "/fr/conferences"
    Then the current entry contains "Don’t be mad, BMAD"
    And the current session is "ikivia-2026"
    When I pick "Epitech Summit Lille" in the rail "Liste des sessions"
    Then the URL hash is "#epitech-summit-lille-2026"
    And the current session is "epitech-summit-lille-2026"
    And the current entry contains "Concevons-nous toujours"
    When I pick "Front-end & Beers" in the rail "Liste des sessions"
    Then the current session is "front-end-and-beers-2026"

  Scenario: Fold the sessions of a talk
    When I open "/fr/conferences"
    And I fold "Concevons-nous toujours" in the rail "Liste des sessions"
    Then the rail "Liste des sessions" hides "DevLille 2026"
    When the URL hash becomes "#devlille-2026"
    Then the current session is "devlille-2026"
    And the rail "Liste des sessions" shows "DevLille 2026"

  Scenario: Drag the pill of the sessions
    Given the viewport is 1440 by 900 pixels
    When I open "/fr/conferences"
    And I drag the rail's pill over "DevLille 2026" without releasing it
    And I release the pill
    Then the rail's pill is under "DevLille 2026"
    And the current session is "devlille-2026"

  Scenario: A talk anchor opens its featured session
    When I open "/fr/conferences#concevons-nous-toujours-des-applications-pour-les-humains"
    Then the current session is "devlille-2026"

  Scenario: A session anchor opens that session
    When I open "/en/talks#axa-summit-seville-2025"
    Then the current session is "axa-summit-seville-2025"

  Scenario: An unknown anchor opens the first session
    When I open "/fr/conferences#nope"
    Then the current session is "ikivia-2026"

  Scenario: Browse the pile of photos of a session
    Given the viewport is 1440 by 1200 pixels
    When I open "/fr/conferences#amsterdam-2026"
    Then the pile shows photo 1 of 4
    And the shown photo is whole, under the abstract
    And the current entry has a rust band with "Don’t be mad, BMAD"
    When I click the button "Photo suivante" of the current entry
    Then the pile shows photo 2 of 4
    When I click the pile of photos
    Then the pile shows photo 3 of 4
    When I click the button "Photo précédente" of the current entry
    And I click the button "Photo précédente" of the current entry
    And I click the button "Photo précédente" of the current entry
    Then the pile shows photo 4 of 4
    When I click the button "Photo suivante" of the current entry
    Then the pile shows photo 1 of 4

  Scenario Outline: The prints of <session> at <width> pixels
    Given the viewport is <width> by 900 pixels
    When I open "/fr/conferences#<session>"
    Then the pile stays inside the block
    And the print on top is at least 180 pixels wide
    And every photo of the session is whole and at most 320 pixels tall

    Examples:
      | width | session        |
      | 1440  | amsterdam-2026 |
      | 1440  | devlille-2026  |
      | 768   | devlille-2026  |

  Scenario: The pile on a phone
    Given the viewport is 390 by 844 pixels
    When I open "/fr/conferences#devlille-2026"
    Then the pile of the session "devlille-2026" stays inside its card
    When I tap the pile of the session "devlille-2026"
    Then the session "devlille-2026" shows "2 / 6"
    And the card on screen contains "DevLille 2026"

  Scenario: The keyboard focus stays visible on the panel
    When I open "/fr/conferences#amsterdam-2026"
    Then the focus ring of the link "Sessionize" is rust
    And the focus ring of the button "Photo suivante" is rust

  Scenario: A session without photo is text only
    When I open "/fr/conferences#devoxx-france-2026"
    Then the current session is "devoxx-france-2026"
    And the session shows no photo

  Scenario: One session at a time on a phone
    Given the viewport is 390 by 844 pixels
    When I open "/fr/conferences"
    Then the card on screen contains "(Ikivia)"
    And the next card sticks out on the right
    And the strip "Sommaire des conférences" names "Don’t be mad, BMAD, Concevons-nous toujours des applications pour les Humains ?, Popover & Anchor position API - The chosen one of modal window solution" above its logos
    And the names of the strip "Sommaire des conférences" are whole, on two lines at most
    And the page does not scroll horizontally
    And the page has no accessibility violations
    When I swipe to the next card
    Then the card on screen contains "Amsterdam"
    And the URL hash is "#amsterdam-2026"
    When I pick "DevLille" in the rail "Sommaire des conférences"
    Then the card on screen contains "DevLille 2026"
    When I drag the rail's pill over "Devoxx" without releasing it
    And I release the pill
    Then the card on screen contains "Devoxx France 2026"
    And the URL hash is "#devoxx-france-2026"

  Scenario Outline: The bottom of a card is there as soon as the card (<from> to <to>)
    Given the viewport is 390 by 844 pixels
    When I open "/fr/conferences#<from>"
    Then the glide to "<to>" never cuts its card and ends within 600 ms

    Examples:
      | from               | to             |
      | ikivia-2026        | devlille-2026  |
      | devoxx-france-2026 | amsterdam-2026 |

  Scenario: A session anchor opens its card on a phone
    Given the viewport is 390 by 844 pixels
    When I open "/fr/conferences#epitech-summit-lille-2026"
    Then the card on screen contains "Epitech Summit Lille"
    And the card on screen is not cut

  Scenario: From desktop to phone without reloading
    When I open "/fr/conferences"
    And the viewport becomes 375 pixels wide
    Then the card on screen contains "Don’t be mad, BMAD"

  Scenario Outline: The talks page at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/en/talks"
    Then the page does not scroll horizontally
    And the page has no accessibility violations

    Examples:
      | width |
      | 375   |
      | 1440  |

  Scenario: The rail has the site's scrollbar
    When I open "/fr/conferences"
    Then the navigation "Liste des sessions" has the site's scrollbar

  Scenario: Scroll through the sessions
    Given the viewport is 1440 by 900 pixels
    When I open "/fr/conferences"
    And I scroll the entries to "devlille-2026"
    Then the current session is "devlille-2026"
    And the URL hash is "#devlille-2026"
    And the rail's pill is under "DevLille 2026"
    And the page has not moved

  Scenario Outline: The link <anchor> lands on its session
    When I open "/fr/conferences#<anchor>"
    Then the current session is "<session>"
    And the entry "<session>" is at the top of the block
    And the page has not moved

    Examples:
      | anchor                                                   | session                 |
      | devlille-2026                                            | devlille-2026           |
      | axa-summit-seville-2025                                  | axa-summit-seville-2025 |
      | concevons-nous-toujours-des-applications-pour-les-humains | devlille-2026           |

  Scenario: From the menu to a session with the keyboard
    When I open "/fr/conferences"
    And I press "Enter" on "DevLille 2026" in the rail "Liste des sessions"
    Then the entry "devlille-2026" is at the top of the block
    When I press "Tab"
    Then the focus is on a link of the entry "devlille-2026"
    And the current session is "devlille-2026"
