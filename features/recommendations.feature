Feature: Recommendations page
  What Julien watches, reads and listens to: the latest month on top, then a
  recap of each year from his Letterboxd lists.

  Scenario Outline: Read a month of picks
    When I open "<path>"
    Then the main heading is "<heading>"
    And the pick "<favorite>" of "<month>" shows "<verdict>"
    And the pick "Midsommar" of "<month>" shows "<recommended>"
    And the pick "Hope" of "<month>" shows "<not recommended>"
    And the section "<month>" has a link "Club Kid" to "https://letterboxd.com/ivespower/film/club-kid/"
    And the section "<month>" has a link "<listen>" to "https://music.apple.com/fr/playlist/november26/pl.u-ZmbllpWuVoYe5XB"
    And every link to another site opens in a new tab
    And the page has no accessibility violations

    Examples:
      | path                | heading         | month         | favorite | verdict       | recommended | not recommended | listen                   |
      | /fr/recommandations | Recommandations | Novembre 2026 | Club Kid | Coup de cœur  | Recommandé  | Déconseillé     | Écouter sur Apple Music  |
      | /en/recommendations | Recommendations | November 2026 | Club Kid | Favorite      | Recommended | Not recommended | Listen on Apple Music    |

  Scenario Outline: Read the recap of a year
    When I open "<path>"
    Then the film ranked 1 of "<recap 2026>" is "Digger"
    And the film ranked 1 of "<recap 2025>" is "The Life of Chuck"

    Examples:
      | path                | recap 2026 | recap 2025 |
      | /fr/recommandations | Récap 2026 | Récap 2025 |
      | /en/recommendations | 2026 recap | 2025 recap |

  Scenario: Unfold the rest of the top films
    When I open "/fr/recommandations"
    And I unfold "Les films 11 à 64" with the keyboard
    Then the film ranked 11 of "Récap 2026" is visible

  Scenario: Share a direct link to a year
    When I open "/fr/recommandations#2025"
    Then the heading "Récap 2025" is in view
    And the element "#2025" lands right below the header

  Scenario Outline: The page at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/recommandations"
    Then the page does not scroll horizontally
    And the page has no accessibility violations

    Examples:
      | width |
      | 390   |
      | 1440  |
