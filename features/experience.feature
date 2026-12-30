Feature: Experience page
  The timeline lists jobs, freelance work and education from the content files, newest first.
  Without JavaScript every entry is on the page. With it, a desktop has a rail
  that picks the entry shown in a single panel, and a phone shows one card at a
  time, to swipe, under a strip of logos.

  Scenario Outline: Read the experience timeline on a phone
    Given the viewport is 375 pixels wide
    When I open "<path>"
    Then the main heading is "<heading>"
    And the section "<work>" lists 5 entries
    And the section "<freelance>" lists 2 entries
    And the section "<education>" lists 4 entries
    And the first entry of "<work>" contains "AXA France"
    And the first entry of "<work>" contains "<current>"
    And the page has a link "LinkedIn" to "https://www.linkedin.com/in/juliengaudet/"
    And the page does not scroll horizontally
    And the page has no accessibility violations

    Examples:
      | path           | heading    | work        | freelance          | education | current      |
      | /fr/parcours   | Parcours   | Expériences | Missions freelance | Formation | Poste actuel |
      | /en/experience | Experience | Experience  | Freelance work     | Education | Current role |

  Scenario: The timeline without JavaScript
    Then without JavaScript "/fr/parcours" lists 11 entries and no button "Élément suivant"

  Scenario: Pick an entry in the timeline
    When I open "/fr/parcours"
    Then the current entry contains "AXA France"
    And the counter reads "01 / 11"
    And the button "Élément précédent" is disabled
    When I pick "BOLD" in the timeline
    Then the current entry contains "BOLD"
    And the URL hash is "#bold-2022"
    And the counter reads "02 / 11"
    When I click the button "Élément suivant"
    Then the current entry contains "Alithya"
    And the URL hash is "#alithya-2019"

  Scenario: Drag the pill of the timeline to an entry
    When I open "/fr/parcours"
    Then the rail's pill is under "AXA France"
    When I drag the rail's pill over "BOLD" without releasing it
    Then the current entry contains "AXA France"
    When I release the pill
    Then the current entry contains "BOLD"
    And the URL hash is "#bold-2022"
    And the rail's pill is under "BOLD"

  Scenario: The pill of the timeline follows the arrows
    When I open "/fr/parcours"
    And I click the button "Élément suivant"
    Then the rail's pill is under "BOLD"

  Scenario: The pill starts its slide from where it is
    When I open "/fr/parcours"
    Then the slide to "Alithya", a taller entry, starts from "AXA France"

  Scenario: Hold the pill at the edge of the timeline to scroll it
    Given the viewport is 1280 pixels wide
    When I open "/fr/parcours"
    And I hold the rail's pill at the bottom of the timeline
    Then the timeline scrolls to its end

  Scenario: An anchor opens its entry
    When I open "/en/experience#efficom-2017"
    Then the current entry contains "Efficom"
    And the counter reads "08 / 11"
    And the selected timeline entry is in view

  Scenario: An unknown anchor opens the first entry
    When I open "/fr/parcours#nope"
    Then the current entry contains "AXA France"

  Scenario: The last entry has no next one
    When I open "/fr/parcours#lycee-albert-chatelet-2009"
    Then the counter reads "11 / 11"
    And the button "Élément suivant" is disabled
    And the button "Élément précédent" is enabled

  Scenario: From desktop to phone without reloading
    When I open "/fr/parcours"
    And the viewport becomes 375 pixels wide
    Then the section "Expériences" lists 5 entries

  Scenario Outline: The experience page at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/en/experience"
    Then the page does not scroll horizontally
    And the page has no accessibility violations

    Examples:
      | width |
      | 375   |
      | 1440  |

  Scenario: The skip link keeps the selected entry
    When I open "/fr/parcours#bold-2022"
    And I follow the skip link "Aller au contenu" with the keyboard
    Then the current entry contains "BOLD"
    And the counter reads "02 / 11"

  Scenario: A tall entry stays above the footer on a short screen
    Given the viewport is 800 by 600 pixels
    When I open "/en/experience#bold-2022"
    Then the current entry ends at least 40 pixels above the footer

  Scenario: The panel keeps a gap above the footer
    Given the viewport is 1440 by 900 pixels
    When I open "/fr/parcours"
    Then the current entry ends at least 40 pixels above the footer

  Scenario: The rail has the site's scrollbar
    When I open "/fr/parcours"
    Then the navigation "Chronologie" has the site's scrollbar

  Scenario Outline: The tags of an entry are sorted by family
    When I open "<path>"
    Then the current entry lists "<tags>" under "<family>"

    Examples:
      | path                    | family             | tags                  |
      | /fr/parcours            | Langages           | TypeScript, JavaScript, HTML, CSS, C# |
      | /fr/parcours            | Frameworks         | React, AngularJS |
      | /fr/parcours            | Méthodes           | Scrum, TDD, BDD |
      | /fr/parcours            | Outils et domaines | GenAI                 |
      | /en/experience#ovh-2015 | Tools and fields   | DNS, Hosting, Support |

  Scenario: The panel is as tall as its content on a large screen
    Given the viewport is 2560 by 1440 pixels
    When I open "/fr/parcours#lesaffre-phileo-2023"
    Then the current entry is at most 600 pixels tall
    And the current entry has a rust band with "Lesaffre · Phileo"

  Scenario Outline: A block shorter than the page is centered on <path>
    Given the viewport is 1440 by 1200 pixels
    When I open "<path>"
    Then the current entry is centered in the height of the page

    Examples:
      | path                                |
      | /fr/parcours                        |
      | /fr/parcours#ovh-2015               |
      | /fr/conferences#devoxx-france-2026  |

  Scenario Outline: No arrows nor counter on <device>
    Given the viewport is <size> pixels
    When I open "<path>"
    Then the page shows no counter and no button "<next>"

    Examples:
      | device               | size         | path            | next             |
      | a phone, Experience  | 390 by 844   | /fr/parcours    | Élément suivant  |
      | a phone, Talks       | 390 by 844   | /fr/conferences | Session suivante |
      | a tablet, Experience | 768 by 1024  | /fr/parcours    | Élément suivant  |
      | a tablet, Talks      | 1024 by 768  | /fr/conferences | Session suivante |

  Scenario: Fold a group of the timeline
    When I open "/fr/parcours"
    Then the timeline group "Expériences" is open and counts 5 entries
    And the timeline group "Missions freelance" is open and counts 2 entries
    And the timeline group "Formation" is open and counts 4 entries
    When I click the timeline group "Expériences"
    Then the timeline group "Expériences" is folded
    And the current entry contains "AXA France"

  Scenario: The pill hides with its folded group
    When I open "/fr/parcours"
    Then the rail's pill is under "AXA France"
    When I click the timeline group "Expériences"
    Then the rail's pill is hidden
    When I click the timeline group "Expériences"
    Then the rail's pill is under "AXA France"

  Scenario: The pill skips the entries of a folded group
    When I open "/fr/parcours#ovh-2015"
    And I click the timeline group "Missions freelance"
    And I drag the rail's pill over "Efficom" without releasing it
    And I release the pill
    Then the current entry contains "Efficom"
    And the timeline group "Missions freelance" is folded
    And the rail's pill is under "Efficom"

  Scenario: An arrow opens the folded group it reaches
    When I open "/fr/parcours#ovh-2015"
    And I click the timeline group "Missions freelance"
    And I click the button "Élément suivant"
    Then the current entry contains "Lesaffre · Phileo"
    And the timeline group "Missions freelance" is open and counts 2 entries
    And the selected timeline entry is in view
    And the rail's pill is under "Lesaffre · Phileo"

  Scenario: A shared link opens the folded group it names
    When I open "/fr/parcours"
    And I click the timeline group "Formation"
    And the URL hash becomes "#cesi-2016"
    Then the timeline group "Formation" is open and counts 4 entries
    And the selected timeline entry is in view

  Scenario: The groups fold without JavaScript
    Then without JavaScript the timeline group "Formation" of "/fr/parcours" folds

  Scenario: One card at a time on a phone
    Given the viewport is 390 by 844 pixels
    When I open "/fr/parcours"
    Then the card on screen contains "AXA France"
    And the next card sticks out on the right
    And the first key point of the card is visible without scrolling
    And the page does not scroll horizontally
    And the page has no accessibility violations

  Scenario: Swipe, tap a logo
    Given the viewport is 390 by 844 pixels
    When I open "/fr/parcours"
    And I swipe to the next card
    Then the card on screen contains "BOLD"
    And the URL hash is "#bold-2022"
    When I pick "Efficom" in the rail "Sommaire du parcours"
    Then the card on screen contains "Efficom"
    And the logo "Efficom" is the current one and in view

  Scenario: Find your way above the cards
    Given the viewport is 390 by 844 pixels
    When I open "/fr/parcours"
    Then the strip "Sommaire du parcours" names "Expériences, Missions freelance, Formation" above its logos

  Scenario: Drag the ring of the strip to a logo
    Given the viewport is 390 by 844 pixels
    When I open "/fr/parcours"
    Then the rail's pill is under "AXA France"
    When I drag the rail's pill over "OVH" without releasing it
    Then the card on screen contains "AXA France"
    When I release the pill
    Then the card on screen contains "OVH"
    And the URL hash is "#ovh-2015"
    And the rail's pill is under "OVH"

  Scenario: Hold the ring at the edge of the strip to scroll it
    Given the viewport is 390 by 844 pixels
    When I open "/fr/parcours"
    And I hold the rail's pill at the right edge of the strip "Sommaire du parcours"
    Then the strip "Sommaire du parcours" scrolls to its end
    When I release the pill
    Then the URL hash is "#lycee-albert-chatelet-2009"

  Scenario: Two quick taps bring the last card tapped
    Given the viewport is 390 by 844 pixels
    When I open "/fr/parcours"
    And I pick "BOLD" in the rail "Sommaire du parcours"
    And I pick "Alithya" in the rail "Sommaire du parcours"
    Then the card on screen contains "Alithya"
    And after 1 second the URL hash is still "#alithya-2019"

  Scenario: An anchor opens its card on a phone
    Given the viewport is 390 by 844 pixels
    When I open "/en/experience#ovh-2015"
    Then the card on screen contains "OVH"

  Scenario: The first card stays without a swipe
    Given the viewport is 390 by 844 pixels
    When I open "/fr/parcours"
    And I pick "BOLD" in the rail "Sommaire du parcours"
    And I pick "AXA France" in the rail "Sommaire du parcours"
    Then the card on screen contains "AXA France"
    And after 1 second the URL hash is still "#axa-france-2024"

  Scenario: The page is as tall as the shown card
    Given the viewport is 390 by 844 pixels
    When I open "/fr/parcours#lycee-albert-chatelet-2009"
    Then the footer is at most 80 pixels below the card on screen
    When I pick "AXA France" in the rail "Sommaire du parcours"
    Then the footer is at most 80 pixels below the card on screen
    When the viewport becomes 320 pixels wide
    Then the card on screen is not cut

  Scenario: The entry stays the same when the layout changes
    Given the viewport is 390 by 844 pixels
    When I open "/fr/parcours"
    And I pick "OVH" in the rail "Sommaire du parcours"
    And the viewport becomes 1440 pixels wide
    Then the current entry contains "OVH"
    When the viewport becomes 390 pixels wide
    Then the card on screen contains "OVH"

  Scenario: With reduced motion the cards do not glide
    Given I prefer reduced motion
    And the viewport is 390 by 844 pixels
    When I open "/fr/parcours"
    And I watch the cards scroll
    And I pick "BOLD" in the rail "Sommaire du parcours"
    Then the card on screen contains "BOLD"
    And the cards moved without gliding
