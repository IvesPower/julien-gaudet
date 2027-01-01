Feature: Skeleton pages
  Every page exists in both languages, with its title, the right language
  and no accessibility violation.

  Scenario Outline: Open a page
    When I open "<path>"
    Then the response status is 200
    And the main heading is "<heading>"
    And the page language is "<lang>"
    And the page has no accessibility violations

    Examples:
      | path                 | heading                                           | lang |
      | /fr                  | Créatif, obstiné, curieux.                        | fr   |
      | /en                  | Creative, stubborn, curious.                      | en   |
      | /fr/parcours         | Parcours                                          | fr   |
      | /en/experience       | Experience                                        | en   |
      | /fr/projets          | Projets                                           | fr   |
      | /en/projects         | Projects                                          | en   |
      | /fr/conferences      | Conférences                                       | fr   |
      | /en/talks            | Talks                                             | en   |
      | /fr/podcast          | On parle ciné qui a mal vieilli, mais avec amour. | fr   |
      | /en/podcast          | Films that aged badly, discussed with love.       | en   |
      | /fr/recommandations | Recommandations         | fr |
      | /en/recommendations | Recommendations        | en |
      | /fr/mentions-legales | Mentions légales                                  | fr   |
      | /en/legal-notice     | Legal notice                                      | en   |

  Scenario Outline: A detail page without content is not found
    When I open "<path>"
    Then the response status is 404
    And the main heading is "404"
    And the page title is "<title> · Julien Gaudet"
    And the page language is "<lang>"

    Examples:
      | path                 | title            | lang |
      | /fr/projets/anything | Page introuvable | fr   |
      | /en/talks/anything   | Page not found   | en   |

  Scenario: The skip link is the first thing the keyboard reaches
    When I open "/fr"
    And I press "Tab"
    Then the focused element is the link "Aller au contenu"
    And the skip link is visible

  Scenario: The skip link is out of sight until then, even above the page
    When I open "/fr"
    Then the skip link is transparent

  Scenario Outline: On a very wide screen, <path> stays centred at <width> pixels
    Given the viewport is <width> by 1440 pixels
    When I open "<path>"
    Then the page content is centred and at most 1440 pixels wide
    And the page does not scroll horizontally

    Examples:
      | path            | width |
      | /fr             | 2560  |
      | /fr/parcours    | 2560  |
      | /fr/conferences | 2560  |
      | /fr/photo       | 2560  |
      | /fr/parcours    | 1500  |
