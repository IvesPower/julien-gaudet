Feature: Site navigation
  The floating navigation reaches every section, in both languages and on a phone.

  Scenario: The current section is marked
    When I open "/fr/projets"
    Then the link "Projets" is marked as the current page

  Scenario Outline: The current section stands out at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/projets"
    And I open the phone menu if there is one
    Then the current section "Projets" has a filled background and a rust underline

    Examples:
      | width |
      | 390   |
      | 1440  |

  Scenario: The recommendations are a section like the others
    When I open "/fr/recommandations"
    Then the link "Recos" is marked as the current page

  Scenario: The monogram leads home
    When I open "/en/talks"
    And I click the link "Julien Gaudet, home"
    Then the URL path is "/en"

  Scenario: The menu opens and closes with the keyboard on a phone
    Given the viewport is 390 pixels wide
    When I open "/fr/parcours"
    Then the link "Conférences" is not visible
    When I focus the button "Menu"
    And I press "Enter"
    Then the link "Conférences" is visible
    And the link "Recos" is visible
    And the link "Mentions légales" is visible
    And the page has no accessibility violations
    When I press "Escape"
    Then the link "Conférences" is not visible
    And the focused element is the button "Menu"

  Scenario Outline: The bar fits just above the phone breakpoint in <lang>
    Given the viewport is 761 pixels wide
    When I open "<path>"
    Then the page does not scroll horizontally
    And the header fits on one line inside the screen

    Examples:
      | lang    | path           |
      | English | /en/experience |
      | French  | /fr/parcours   |

  Scenario: An anchor lands below the floating header
    When I open "/fr/conferences#devlille-2026"
    Then the element "#devlille-2026" starts below the header

  Scenario: The navigation is frosted glass
    When I open "/fr"
    Then the main navigation blurs what is behind it

  Scenario: Choosing a section closes the phone menu
    Given the viewport is 390 pixels wide
    When I open "/fr/parcours"
    And I click the button "Menu"
    And I click the link "Projets" in the phone menu
    Then the URL path is "/fr/projets"
    And the link "Conférences" is not visible

  Scenario: The phone menu scrolls when the screen is short
    Given the viewport is 667 by 375 pixels
    When I open "/fr/parcours"
    And I click the button "Menu"
    Then the phone menu fits in the screen
    When I click the link "Mentions légales" in the phone menu
    Then the URL path is "/fr/mentions-legales"
