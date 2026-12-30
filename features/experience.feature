Feature: Experience page
  The timeline lists jobs, freelance work and education from the content files, newest first.
  On a phone, or without JavaScript, every entry is on the page; on a desktop
  with JavaScript, a rail picks the entry shown in a single panel.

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
      | /fr/parcours            | Langages           | TypeScript, CSS       |
      | /fr/parcours            | Outils et domaines | GenAI                 |
      | /en/experience#ovh-2015 | Tools and fields   | DNS, Hosting, Support |

  Scenario: The panel is as tall as its content on a large screen
    Given the viewport is 2560 by 1440 pixels
    When I open "/fr/parcours#lesaffre-phileo-2023"
    Then the current entry is at most 600 pixels tall
    And the current entry has a rust band with "Lesaffre · Phileo"

  Scenario: The arrows stay in place from one entry to the next
    When I open "/fr/parcours"
    And I note where the button "Élément suivant" is
    And I click the button "Élément suivant"
    Then the current entry contains "BOLD"
    And the button "Élément suivant" has not moved
