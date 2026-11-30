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
      | Photo : ouvrir la page        | /fr/photo       |
      | Pizza Ananar : ouvrir la page | /fr/podcast     |

  Scenario: The arrows move through the posters
    When I open "/fr"
    Then the button "Affiche précédente" is disabled
    When I click the button "Affiche suivante"
    Then the posters have scrolled
    When I click the button "Affiche suivante" 3 more times
    Then the button "Affiche suivante" is disabled
    And the button "Affiche précédente" is enabled

  Scenario: Posters without JavaScript
    Then without JavaScript "/en" lists 5 posters and no button "Next poster"

  Scenario: The posters fit a phone
    Given the viewport is 375 pixels wide
    When I open "/en"
    Then the page does not scroll horizontally
    And the page has no accessibility violations
