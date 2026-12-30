Feature: Talks page
  Every talk is one block listing each time it was given, with an anchor
  per talk and per session. Without JavaScript, every talk and session is on
  the page. With it, a rail picks the talk shown in a single panel on a
  desktop, a phone shows one talk at a time, to swipe, and chips pick its
  session.

  Scenario Outline: Browse the talks
    When I open "<path>"
    Then the main heading is "<heading>"
    And the page has a link "<sessionize>" to "https://sessionize.com/julien-gaudet/"
    And the page has no accessibility violations

    Examples:
      | path            | heading     | sessionize         |
      | /fr/conferences | Conférences | Profil Sessionize  |
      | /en/talks       | Talks       | Sessionize profile |

  Scenario: A talk given several times is a single block
    Given the viewport is 375 pixels wide
    When I open "/fr/conferences"
    Then the talk "concevons-nous-toujours-des-applications-pour-les-humains" lists 5 sessions
    And the page has exactly one block for that talk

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
    Then without JavaScript "/fr/conferences" lists 3 entries and no button "Talk suivant"

  Scenario: Pick a talk, then a session
    When I open "/fr/conferences"
    Then the current entry contains "Don’t be mad, BMAD"
    And the counter reads "01 / 03"
    And the button "Talk précédent" is disabled
    And the current session is "ikivia-2026"
    When I pick "Concevons-nous toujours" in the rail "Liste des talks"
    Then the URL hash is "#concevons-nous-toujours-des-applications-pour-les-humains"
    And the counter reads "02 / 03"
    And the current session is "devlille-2026"
    When I pick the session "Epitech Summit Lille"
    Then the URL hash is "#epitech-summit-lille-2026"
    And the current session is "epitech-summit-lille-2026"
    When I click the button "Talk suivant"
    Then the current entry contains "Popover & Anchor position API"
    And the button "Talk suivant" is disabled

  Scenario: Drag the pill of the talks
    When I open "/fr/conferences"
    And I drag the rail's pill over "Concevons-nous toujours" without releasing it
    And I release the pill
    Then the counter reads "02 / 03"
    And the rail's pill is under "Concevons-nous toujours"

  Scenario: A talk anchor opens its featured session
    When I open "/fr/conferences#dont-be-mad-bmad"
    Then the current session is "ikivia-2026"

  Scenario: A session anchor opens its talk on that session
    When I open "/en/talks#axa-summit-seville-2025"
    Then the counter reads "02 / 03"
    And the current session is "axa-summit-seville-2025"

  Scenario: An unknown anchor opens the first talk
    When I open "/fr/conferences#nope"
    Then the current session is "ikivia-2026"

  Scenario: Browse the photos of a session
    When I open "/fr/conferences#amsterdam-2026"
    Then the session shows 1 photo and 4 thumbnails
    And the shown photo is whole, under the abstract
    And the current entry has a rust band with "Don’t be mad, BMAD"
    When I click the button "Photo 2 sur 4"
    Then the button "Photo 2 sur 4" is the current one
    And the session shows 1 photo and 4 thumbnails
    When I click the button "Photo suivante"
    Then the button "Photo 3 sur 4" is the current one
    When I click the button "Photo 4 sur 4"
    Then the button "Photo suivante" is disabled
    When I click the button "Photo précédente"
    Then the button "Photo 3 sur 4" is the current one
    And the thumbnails are centered under the photo
    And the photo arrows are glass buttons close to the photo

  Scenario: A portrait photo does not stretch the panel
    When I open "/fr/conferences#amsterdam-2026"
    Then every photo of the session is whole and at most 320 pixels tall

  Scenario: The panel stops at its content on a large screen
    Given the viewport is 2560 by 1440 pixels
    When I open "/fr/conferences"
    Then the current entry ends above the bottom of the screen
    And the current entry is at most 1150 pixels tall

  Scenario: The keyboard focus stays visible on the panel
    When I open "/fr/conferences#amsterdam-2026"
    Then the focus ring of the button "Talk suivant" is white
    And the focus ring of the session chip "(Ikivia)" is white
    And the focus ring of the link "Sessionize" is rust
    And the focus ring of the button "Photo 2 sur 4" is rust

  Scenario: A session without photo is text only
    When I open "/fr/conferences#devoxx-france-2026"
    Then the current session is "devoxx-france-2026"
    And the session shows no image

  Scenario Outline: The chips have a title
    When I open "/fr/conferences#<talk>"
    Then the current entry shows "<label>" above its chips

    Examples:
      | talk                        | label    |
      | dont-be-mad-bmad            | Sessions |
      | popover-anchor-position-api | Session  |

  Scenario: One talk at a time on a phone
    Given the viewport is 390 by 844 pixels
    When I open "/fr/conferences"
    Then the card on screen contains "Don’t be mad, BMAD"
    And the next card sticks out on the right
    And the counter reads "01 / 03"
    And the strip "Sommaire des talks" names "Passés" above its logos
    And the arrows are between the strip "Sommaire des talks" and the cards
    And the page does not scroll horizontally
    And the page has no accessibility violations
    When I swipe to the next card
    Then the card on screen contains "Concevons-nous toujours"
    And the counter reads "02 / 03"
    When I click the button "Talk suivant"
    Then the card on screen contains "Popover & Anchor position API"
    When I drag the rail's pill over "BMAD" without releasing it
    And I release the pill
    Then the card on screen contains "Don’t be mad, BMAD"
    And the counter reads "01 / 03"

  Scenario: Pick a session on a phone
    Given the viewport is 390 by 844 pixels
    When I open "/fr/conferences#devlille-2026"
    Then the card on screen contains "Concevons-nous toujours"
    When I pick the session "Epitech Summit Lille" of the card on screen
    Then the URL hash is "#epitech-summit-lille-2026"
    And the talk "concevons-nous-toujours-des-applications-pour-les-humains" shows 1 session
    And the card on screen is not cut
    And the counter reads "02 / 03"

  Scenario: From desktop to phone without reloading
    When I open "/fr/conferences"
    And the viewport becomes 375 pixels wide
    Then the talk "concevons-nous-toujours-des-applications-pour-les-humains" shows 1 session
    And the card on screen contains "Don’t be mad, BMAD"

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
    Then the navigation "Liste des talks" has the site's scrollbar

  Scenario: The panel keeps a gap above the footer
    Given the viewport is 1440 by 900 pixels
    When I open "/fr/conferences"
    Then the current entry ends at least 40 pixels above the footer
