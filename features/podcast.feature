Feature: Pizza Ananar page
  The podcast page lists where to listen, the latest episodes from the RSS
  feed and where to follow the show.

  Scenario Outline: Browse the podcast page
    When I open "<path>"
    Then the main heading is "<heading>"
    And the section "<latest>" lists 6 entries
    And every episode has a duration and a listen link
    And the page has a link "Spotify" to "https://open.spotify.com/show/1LdUBs4VVKeK0KZixWwKGE"
    And the page has a link "TikTok @pizza.ananar" to "https://www.tiktok.com/@pizza.ananar"
    And the page has a link "Letterboxd Franck" to "https://boxd.it/giSu1"
    And the page has a link "Letterboxd Julien" to "https://boxd.it/8HCep"
    And the page has a link "<editing>" to "<projects>"
    And the page has no accessibility violations

    Examples:
      | path        | heading                                           | latest            | editing                                                                                  | projects     |
      | /fr/podcast | On parle ciné qui a mal vieilli, mais avec amour. | Derniers épisodes | Les coulisses du montage podcleaner-clips et podcleaner-editor sont nés pour ce podcast. | /fr/projets  |
      | /en/podcast | Films that aged badly, discussed with love.       | Latest episodes   | Behind the edit podcleaner-clips and podcleaner-editor were built for this podcast.      | /en/projects |

  Scenario Outline: The podcast page at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/podcast"
    Then the page does not scroll horizontally
    And the page has no accessibility violations

    Examples:
      | width |
      | 390   |
      | 1440  |

  @fixture-feed
  Scenario: The newest episode comes first
    When I open "/fr/podcast"
    Then the first entry of "Derniers épisodes" contains "Astérix & Obélix : Mission Cléopâtre"
