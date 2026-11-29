Feature: Pizza Ananar page
  The podcast page lists where to listen, the latest episodes from the RSS
  feed and where to follow the show.

  Scenario Outline: Browse the podcast page
    When I open "<path>"
    Then the main heading is "<heading>"
    And the section "<latest>" lists 6 entries
    And every episode has a duration and a listen link
    And the page has a link "Spotify" to "https://open.spotify.com/show/1LdUBs4VVKeK0KZixWwKGE"
    And the page has a link "TikTok" to "https://www.tiktok.com/@pizza.ananar"
    And the page has no accessibility violations

    Examples:
      | path        | heading                                 | latest            |
      | /fr/podcast | Un podcast cinéma avec Franck et Julien | Derniers épisodes |
      | /en/podcast | A film podcast with Franck and Julien   | Latest episodes   |

  @fixture-feed
  Scenario: The newest episode comes first
    When I open "/fr/podcast"
    Then the first entry of "Derniers épisodes" contains "Astérix & Obélix : Mission Cléopâtre"
