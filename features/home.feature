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

