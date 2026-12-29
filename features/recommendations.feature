Feature: Recommendations page
  What Julien watches, reads and listens to: one month, then
  one yearly recap, each picked with a wheel; the recaps come from his Letterboxd lists.

  Scenario Outline: Read a month of picks
    When I open "<path>"
    Then the main heading is "<heading>"
    And the pick "<favorite>" of "<month>" shows "<verdict>"
    And the pick "Midsommar" of "<month>" shows "<recommended>"
    And the pick "Hope" of "<month>" shows "<not recommended>"
    And the section "<month>" has a link "Club Kid" to "https://letterboxd.com/ivespower/film/club-kid/"
    And the section "<month>" has a link "<listen>" to "https://music.apple.com/fr/playlist/november26/pl.u-ZmbllpWuVoYe5XB"
    And the section "<month>" has the playlist "<playlist>"
    And every link to another site opens in a new tab
    And the page has no accessibility violations

    Examples:
      | path                | heading         | month         | favorite | verdict       | recommended | not recommended | listen                   | playlist                |
      | /fr/recommandations | Recommandations | Novembre 2026 | Club Kid | Coup de cœur  | Recommandé  | Déconseillé     | Écouter sur Apple Music  | La playlist de novembre |
      | /en/recommendations | Recommendations | November 2026 | Club Kid | Favorite      | Recommended | Not recommended | Listen on Apple Music    | The November playlist   |

  Scenario: Tell the kinds of works apart
    When I open "/fr/recommandations"
    Then the pick "Club Kid" of "Novembre 2026" has the tag "Film"
    And the pick "Wayward Pines, tome 2 : Rébellion" of "Novembre 2026" has the tag "Livre"

  Scenario Outline: Find Julien's profiles
    When I open "<path>"
    Then the list "<profiles>" has a link "Letterboxd" to "https://letterboxd.com/IvesPower/"

    Examples:
      | path                | profiles    |
      | /fr/recommandations | Mes profils |
      | /en/recommendations | My profiles |

  Scenario Outline: One year at a time, picked with the arrows
    When I open "<path>"
    Then the film ranked 1 of "<recap 2026>" is "Digger"
    And the recap "<recap 2025>" is not shown
    And the button "<newer>" is disabled
    When I click the button "<older>"
    Then the film ranked 1 of "<recap 2025>" is "The Life of Chuck"
    And the recap "<recap 2026>" is not shown
    And the URL hash is "#2025"
    And the button "<older>" is disabled
    When I click the button "<newer>"
    Then the film ranked 1 of "<recap 2026>" is "Digger"

    Examples:
      | path                | recap 2026 | recap 2025 | newer          | older            |
      | /fr/recommandations | Récap 2026 | Récap 2025 | Année suivante | Année précédente |
      | /en/recommendations | 2026 recap | 2025 recap | Next year      | Previous year    |

  Scenario: Turn the year with the mouse wheel
    When I open "/fr/recommandations"
    And I turn the wheel "Année" down
    Then the film ranked 1 of "Récap 2025" is "The Life of Chuck"

  Scenario: Turn the year with the keyboard
    When I open "/fr/recommandations"
    And I press "ArrowDown" on the wheel "Année"
    Then the wheel "Année" reads "2025"
    And the film ranked 1 of "Récap 2025" is "The Life of Chuck"
    When I press "ArrowUp" on the wheel "Année"
    Then the wheel "Année" reads "2026"

  Scenario: A single month has no wheel
    When I open "/fr/recommandations"
    Then the wheel "Année" reads "2026"
    And there is no wheel "Mois"

  Scenario: Every year without JavaScript
    Then without JavaScript "/fr/recommandations" shows the recaps "Récap 2026" and "Récap 2025"

  Scenario Outline: Rank numbers stay on their posters at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/recommandations"
    Then every rank number of "Récap 2026" sits on the corner of its poster

    Examples:
      | width |
      | 390   |
      | 1440  |
      | 2000  |

  Scenario: Unfold the rest of the top films
    When I open "/fr/recommandations"
    And I unfold "Les films 11 à 64" with the keyboard
    Then the film ranked 11 of "Récap 2026" is visible

  Scenario Outline: Share a direct link to a year at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/recommandations#2025"
    Then the film ranked 1 of "Récap 2025" is "The Life of Chuck"
    And the wheel "Année" reads "2025"
    And the heading "Mon récap 2025" lands right below the header

    Examples:
      | width |
      | 390   |
      | 1440  |

  Scenario Outline: The page at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/recommandations"
    Then the page does not scroll horizontally
    And the page has no accessibility violations

    Examples:
      | width |
      | 320   |
      | 390   |
      | 1440  |
