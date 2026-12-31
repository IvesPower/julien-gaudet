Feature: Home page
  The home page introduces Julien, leads to every section and to the contact block.

  Scenario Outline: The first screen
    When I open "<path>"
    Then the main heading is "<heading>"
    And the page contains "<intro>"
    And the section "<heading>" has a link "<experience>" to "<experienceHref>"
    And the section "<heading>" has a link "<talks>" to "<talksHref>"
    And the section "<heading>" has a link "Podcast" to "<podcastHref>"
    And the image "<avatar>" is visible
    And the page has no accessibility violations

    Examples:
      | path | heading                      | intro                              | experience | experienceHref | talks       | talksHref       | podcastHref | avatar                                                             |
      | /fr  | Créatif, obstiné, curieux.   | Développeur front chez AXA France. | Parcours   | /fr/parcours   | Conférences | /fr/conferences | /fr/podcast | Julien en pâte à modeler, en train de coder sur son Mac à son bureau |
      | /en  | Creative, stubborn, curious. | Front-end developer at AXA France. | Experience | /en/experience | Talks       | /en/talks       | /en/podcast | Clay Julien coding on his Mac at his desk                          |

  Scenario Outline: New picks are announced for a week on <path> at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "<path>"
    Then the new picks are announced only the week they come out, with a link to "<href>"

    Examples:
      | path | width | href                |
      | /fr  | 320   | /fr/recommandations |
      | /fr  | 390   | /fr/recommandations |
      | /fr  | 1024  | /fr/recommandations |
      | /fr  | 1440  | /fr/recommandations |
      | /en  | 390   | /en/recommendations |
      | /en  | 1440  | /en/recommendations |

  Scenario: The arrow leads to the posters
    When I open "/fr"
    And I click the link "Descendre à la section suivante"
    Then the heading "Par où commencer ?" is in view

  Scenario Outline: Every section has a poster
    When I open "/fr"
    Then the section "Par où commencer ?" has a link "<name>" to "<href>"

    Examples:
      | name                          | href            |
      | Parcours : ouvrir la page     | /fr/parcours    |
      | Conférences : ouvrir la page  | /fr/conferences |
      | Projets : ouvrir la page      | /fr/projets     |
      | Pizza Ananar : ouvrir la page | /fr/podcast     |
      | Recommandations : ouvrir la page | /fr/recommandations |

  Scenario: The poster furthest from the first one comes with the arrow
    When I open "/fr"
    And I click the button "Affiche suivante"
    Then the section "Par où commencer ?" has a link "Photo : ouvrir la page" to "/fr/photo"

  Scenario: The posters loop in both directions
    When I open "/fr"
    Then the current poster is "Parcours : ouvrir la page"
    When I click the button "Affiche précédente"
    Then the current poster is "Recommandations : ouvrir la page"
    When I click the button "Affiche suivante" 2 more times
    Then the current poster is "Conférences : ouvrir la page"
    And the button "Affiche précédente" is enabled
    And the button "Affiche suivante" is enabled

  Scenario: Dragging moves to the next poster
    When I open "/fr"
    And I drag the posters 300 pixels to the left
    Then the current poster is "Conférences : ouvrir la page"
    And the URL path is "/fr"

  Scenario: The posters follow the pointer
    When I open "/fr"
    And I hold the posters 120 pixels to the left
    Then the posters leave no empty side
    And the dots are between two posters

  Scenario: Buttons grow under the mouse
    When I open "/fr"
    Then the button "Affiche suivante" grows under the mouse

  Scenario: The centre poster has no drop shadow
    When I open "/fr"
    Then the current poster casts no drop shadow

  Scenario: Posters without JavaScript
    Then without JavaScript "/en" lists 6 posters and no button "Next poster"

  Scenario: The posters fit a phone
    Given the viewport is 375 pixels wide
    When I open "/en"
    Then the page does not scroll horizontally
    And the page has no accessibility violations

  Scenario: Contact from the header
    When I open "/fr/parcours"
    And I click the link "Contact"
    Then the URL path is "/fr"
    And the heading "Un projet, une question ?" is in view

  Scenario: Ways to reach Julien
    When I open "/en"
    Then the section "A project, a question?" has a link "LinkedIn" to "https://www.linkedin.com/in/juliengaudet/"
    And the section "A project, a question?" has a link "Instagram" to "https://www.instagram.com/ives_power/"

  Scenario: The contact panel stays in the colors of the charter
    When I open "/fr"
    Then the glass of the contact panel does not blur the rust

  Scenario: The contact links share a line on a phone
    Given the viewport is 390 by 844 pixels
    When I open "/fr"
    Then the links "LinkedIn" and "Sessionize" of the contact panel are on one line
    And the contact links are at most 40 pixels below the text

  Scenario Outline: The home page at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr"
    Then the page does not scroll horizontally
    And the page has no accessibility violations

    Examples:
      | width |
      | 375   |
      | 1024  |
      | 1440  |

  Scenario: The keyboard keeps its place on the arrows
    When I open "/fr"
    And I focus the button "Affiche suivante"
    And I press "Enter" 6 times
    Then the focused element is the button "Affiche suivante"
    And the current poster is "Parcours : ouvrir la page"

  Scenario Outline: The contact illustration only shows when it has room
    Given the viewport is <width> pixels wide
    When I open "/fr"
    Then the contact illustration is <state>

    Examples:
      | width | state   |
      | 375   | hidden  |
      | 1024  | hidden  |
      | 1440  | visible |

  Scenario Outline: The home avatar keeps a gap above the posters at <width> by <height> pixels
    Given the viewport is <width> by <height> pixels
    When I open "/fr"
    Then the home avatar ends at least 24 pixels above the posters

    Examples:
      | width | height |
      | 375   | 667    |
      | 375   | 812    |
      | 768   | 1024   |
