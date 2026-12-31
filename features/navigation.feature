Feature: Site navigation
  The floating navigation reaches every section, in both languages and on a phone.

  Scenario: The current section is marked
    When I open "/fr/projets"
    Then the link "Projets" is marked as the current page

  Scenario: The current section stands out in the bar
    When I open "/fr/projets"
    Then the pill is under "Projets"

  Scenario: The current section does not blink while the page loads
    Given I watch the rust behind the current section
    When I open "/fr/projets"
    Then the pill is under "Projets"
    And the rust never faded

  Scenario: The current section stands out in the phone menu
    Given the viewport is 390 pixels wide
    When I open "/fr/projets"
    And I click the button "Menu"
    Then the current section "Projets" has a rust tint and no underline

  Scenario: The current section stands out without JavaScript
    Then without JavaScript "/fr/projets" fills the current section "Projets"

  Scenario: The pill slides to the section I choose
    When I open "/fr/parcours"
    And I watch the pill
    And I choose the section "Podcast" in the bar
    Then the URL path is "/fr/podcast"
    And the pill is under "Podcast"
    And the pill slid there

  Scenario: A busy page does not hold the pill back
    When I open "/fr/parcours"
    Then choosing "Photo" slides the pill without the page's help

  Scenario: Drag the pill to a section
    When I open "/fr/parcours"
    And I drag the pill over "Photo" without releasing it
    Then the pill is under "Photo"
    And the URL path is "/fr/parcours"
    When I release the pill
    Then the URL path is "/fr/photo"
    And the pill is under "Photo"

  Scenario: A pill put back where it was opens nothing
    When I open "/fr/photo"
    And I drag the pill over "Podcast" without releasing it
    And I drag the pill over "Photo" without releasing it
    And I release the pill
    Then the pill is under "Photo"
    And the URL path is "/fr/photo"

  Scenario: Past the end of the bar the pill comes back to the last section
    When I open "/fr/podcast"
    And I drag the pill 300 pixels past "Recos"
    And I release the pill
    Then the URL path is "/fr/recommandations"
    And the pill is under "Recos"

  Scenario: The pill follows the browser's back button
    When I open "/fr/parcours"
    And I choose the section "Projets" in the bar
    Then the URL path is "/fr/projets"
    When I go back
    Then the URL path is "/fr/parcours"
    And the pill is under "Parcours"

  Scenario: No pill outside the sections
    When I open "/fr"
    Then the bar has no pill
    When I choose the section "Photo" in the bar
    Then the URL path is "/fr/photo"
    And the pill is under "Photo"
    When I click the link "Julien Gaudet, accueil"
    Then the bar has no pill

  Scenario: The pill follows a resized window
    When I open "/fr/recommandations"
    And the viewport becomes 800 pixels wide
    Then the pill is under "Recos"

  Scenario: With reduced motion the pill does not slide
    Given I prefer reduced motion
    When I open "/fr/parcours"
    And I watch the pill
    And I choose the section "Podcast" in the bar
    Then the pill is under "Podcast"
    And the pill did not slide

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

  Scenario Outline: The header stays readable at <width> px over <background>
    Given the viewport is <width> pixels wide
    When I open "/fr/projets"
    And <background> is behind the header
    Then every text of the header has a contrast of at least 4.5

    Examples:
      | width | background  |
      | 1440  | the page    |
      | 1440  | a rust band |
      | 1440  | black       |
      | 768   | a rust band |
      | 390   | a rust band |

  Scenario: A section under the mouse stays readable over a rust band
    When I open "/fr/projets"
    And a rust band is behind the header
    And I hover the section "Photo" in the bar
    Then every text of the header has a contrast of at least 4.5

  Scenario: The phone menu stays readable over a rust band
    Given the viewport is 390 pixels wide
    When I open "/fr/projets"
    And a rust band is behind the header
    And I click the button "Menu"
    Then every text of the header has a contrast of at least 4.5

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
