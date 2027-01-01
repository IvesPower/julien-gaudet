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

  @fixture-feed
  Scenario Outline: Read a whole description (<path>)
    Given the viewport is 390 by 844 pixels
    When I open "<path>"
    Then the episode "Mission Impossible 2" does not show "se passer d'espionnage"
    When I click the button "<more> Mission Impossible 2"
    Then the episode "Mission Impossible 2" shows "se passer d'espionnage"
    And the page has no accessibility violations
    When I click the button "<less> Mission Impossible 2"
    Then the episode "Mission Impossible 2" does not show "se passer d'espionnage"

    Examples:
      | path        | more            | less       |
      | /fr/podcast | Lire la suite : | Réduire :  |
      | /en/podcast | Read more:      | Show less: |

  @fixture-feed
  Scenario: A whole description without JavaScript
    Then without JavaScript the episode "Mission Impossible 2" of "/fr/podcast" shows "se passer d'espionnage"

  Scenario Outline: The films of a season, from best to worst
    When I open "<path>"
    Then the film ranked 1 of "<season 2>" is "Independence Day"
    And "<asterix>" is a film of "<season 2>"
    And every film of "<season 2>" has a poster
    And every film of "<season 2>" has a rating
    And the section "<season 2>" says "<whose>"
    And the recap "<season 1>" is not shown
    When I click the button "<previous>"
    Then the film ranked 1 of "<season 1>" is "<die hard>"
    And the URL hash is "#saison-1"
    When I unfold "<rest>" with the keyboard
    Then the film ranked 17 of "<season 1>" is "Eragon"

    Examples:
      | path        | season 2 | season 1 | previous          | asterix | die hard | rest | whose |
      | /fr/podcast | Saison 2 | Saison 1 | Saison précédente | Astérix & Obélix : Mission Cléopâtre | Piège de cristal | Les films 11 à 17 | Mon classement de tous les films de la saison |
      | /en/podcast | Season 2 | Season 1 | Previous season   | Asterix & Obelix: Mission Cleopatra | Die Hard | Films 11 to 17 | My ranking of every film of the season |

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
