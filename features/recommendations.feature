Feature: Recommendations page
  What Julien watches, reads and listens to, in three tabs drawn as fans of
  posters: the picks of a month, the top of a year and its catch-ups, each
  picked with a wheel. The yearly lists come from Letterboxd.

  Scenario Outline: Read a month of picks
    When I open "<path>#2026-11"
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

  Scenario: The first cover loads at once, the others when they come near
    When I open "/fr/recommandations"
    Then only the first cover of the latest month loads at once

  Scenario: Tell the kinds of works apart
    When I open "/fr/recommandations#2026-11"
    Then the pick "Club Kid" of "Novembre 2026" has the tag "Film"
    And the pick "Wayward Pines, tome 2 : Rébellion" of "Novembre 2026" has the tag "Livre"

  Scenario Outline: Find Julien's profiles
    When I open "<path>"
    Then the list "<profiles>" has a link "Letterboxd" to "https://letterboxd.com/IvesPower/"
    And the list "<profiles>" has a link "Babelio" to "https://www.babelio.com/monprofil.php?id_user=2363700"
    And the list "<profiles>" has a link "Apple Music" to "https://music.apple.com/profile/julien441"
    And the section "<profiles>" says "<words>"
    And the list "<profiles>" closes the page

    Examples:
      | path                | profiles    | words |
      | /fr/recommandations | Mes profils | Si tu veux me suivre directement, voilà mes profils culturels |
      | /en/recommendations | My profiles | If you want to follow me directly, here are my culture profiles |

  Scenario Outline: One year at a time, picked with the arrows
    When I open "<path>#2026"
    Then the film ranked 1 of "<recap 2026>" is "Digger"
    And the recap "<recap 2025>" is not shown
    And the button "<newer>" is disabled
    When I click the button "<older>"
    Then the film ranked 1 of "<recap 2025>" is "<chuck>"
    And the recap "<recap 2026>" is not shown
    And the URL hash is "#2025"
    And the button "<older>" is disabled
    When I click the button "<newer>"
    Then the film ranked 1 of "<recap 2026>" is "Digger"

    Examples:
      | path                | recap 2026 | recap 2025 | newer          | older            | chuck |
      | /fr/recommandations | Top 2026 | Top 2025 | Année suivante | Année précédente | Life of Chuck |
      | /en/recommendations | 2026 top | 2025 top | Next year      | Previous year    | The Life of Chuck |

  Scenario: Turn the year with the mouse wheel
    When I open "/fr/recommandations#2026"
    And I turn the wheel "Année" down
    Then the film ranked 1 of "Top 2025" is "Life of Chuck"

  Scenario: At the last year, the mouse wheel scrolls the page again
    When I open "/fr/recommandations#2025"
    Then the wheel "Année" reads "2025"
    And turning the wheel "Année" down scrolls the page

  Scenario: The films of a year come in one after another
    When I open "/fr/recommandations#2026"
    And I click the button "Année précédente"
    Then the films move in one after another
    And the film ranked 1 of "Top 2025" is "Life of Chuck"

  Scenario: The films of a year only fade in when I prefer reduced motion
    Given I prefer reduced motion
    When I open "/fr/recommandations#2026"
    And I click the button "Année précédente"
    Then the films fade in without moving
    And the film ranked 1 of "Top 2025" is "Life of Chuck"

  Scenario: Quick clicks end on the year I asked for
    When I open "/fr/recommandations#2026"
    And I click the button "Année précédente"
    And I click the button "Année suivante"
    Then the film ranked 1 of "Top 2026" is "Digger"
    And the wheel "Année" reads "2026"

  Scenario: Cards grow under the mouse
    When I open "/fr/recommandations#2026-11"
    Then the pick "Hope" of "Novembre 2026" grows under the mouse

  Scenario: Posters of a list grow under the mouse
    When I open "/fr/recommandations#2026"
    Then the poster ranked 2 of "Top 2026" grows under the mouse
    And the poster ranked 5 of "Top 2026" grows under the mouse

  Scenario: Cards stay still when I prefer reduced motion
    Given I prefer reduced motion
    When I open "/fr/recommandations#2026-11"
    Then the pick "Hope" of "Novembre 2026" does not grow under the mouse

  Scenario: Posters of a list stay still when I prefer reduced motion
    Given I prefer reduced motion
    When I open "/fr/recommandations#2026"
    Then the poster ranked 2 of "Top 2026" does not grow under the mouse

  Scenario: Turn the year with the keyboard
    When I open "/fr/recommandations#2026"
    And I press "ArrowDown" on the wheel "Année"
    Then the wheel "Année" reads "2025"
    And the film ranked 1 of "Top 2025" is "Life of Chuck"
    When I press "ArrowUp" on the wheel "Année"
    Then the wheel "Année" reads "2026"

  Scenario Outline: Three favorites fill one line at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/recommandations#2026-12"
    Then the 3 favorites of "Décembre 2026" fill one line

    Examples:
      | width |
      | 1440  |
      | 1100  |
      | 800   |

  Scenario: Turn the month with the keyboard
    When I open "/fr/recommandations#2026-11"
    Then the wheel "Mois" reads "Novembre 2026"
    When I press "ArrowUp" on the wheel "Mois"
    Then the wheel "Mois" reads "Décembre 2026"
    And the pick "In Waves" of "Décembre 2026" shows "Coup de cœur"
    And the URL hash is "#2026-12"

  Scenario: Every part without JavaScript
    Then without JavaScript "/fr/recommandations" shows the recaps "Top 2026" and "Top 2025"
    And without JavaScript "/fr/recommandations" shows the recaps "Rattrapages 2026" and "Rattrapages 2025"
    And without JavaScript "/fr/recommandations" has the tab "Mes tops" to "#2026"

  Scenario Outline: A podium, then posters of one size at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/recommandations#2026"
    Then every rank number of "Top 2026" sits on the corner of its poster
    And the top 3 of "Top 2026" is a podium on one line
    And the posters 4 to 10 of "Top 2026" have the same size
    And every poster of "Top 2026" is inside the screen

    Examples:
      | width |
      | 390   |
      | 1440  |
      | 2000  |

  Scenario Outline: Unfold the posters of the other films of <list>
    When I open "/fr/recommandations<anchor>"
    And I unfold "Les films 11 à" with the keyboard
    Then the film ranked 11 of "<list>" is visible
    And every film of "<list>" has a poster

    Examples:
      | list             | anchor            |
      | Top 2026         | #2026             |
      | Rattrapages 2026 | #rattrapages-2026 |

  Scenario: A single film after the first ten
    When I open "/fr/recommandations#rattrapages-2025"
    And I unfold "Le film 11" with the keyboard
    Then the film ranked 11 of "Rattrapages 2025" is visible

  Scenario: A long title does not widen its poster on a phone
    Given the viewport is 375 pixels wide
    When I open "/fr/recommandations#rattrapages-2026"
    And I unfold "Les films 11 à" with the keyboard
    Then every poster of the list "Rattrapages 2026" has the same width

  Scenario Outline: The films have the title of the page language
    When I open "<path>"
    Then the film ranked 1 of "<list>" is "<title>"

    Examples:
      | path                                 | list             | title                  |
      | /fr/recommandations#rattrapages-2026 | Rattrapages 2026 | Le Tombeau des Lucioles |
      | /en/recommendations#rattrapages-2026 | 2026 catch-ups   | Grave of the Fireflies |

  @fixture-feed
  Scenario Outline: A film added on Letterboxd shows up by itself
    When I open "<path>#2026"
    Then the film ranked 5 of "<list>" is "<title>"

    Examples:
      | path                | list     | title                |
      | /fr/recommandations | Top 2026 | Le Film de l'exemple |
      | /en/recommendations | 2026 top | The Example Film     |

  Scenario Outline: Open a part with its fan
    When I open "<path>#2026-11"
    Then the tab "<months>" is open
    When I open the tab "<tops>"
    Then the tab "<tops>" is open
    And the film ranked 1 of "<top 2026>" is "Digger"
    And the URL hash is "#2026"
    And the films have come in
    And the page has no accessibility violations
    When I open the tab "<catch-ups>"
    Then the tab "<catch-ups>" is open
    And the recap "<top 2026>" is not shown
    And the URL hash is "#rattrapages-2026"
    And the films have come in
    And the page has no accessibility violations
    When I open the tab "<months>"
    Then the pick "Club Kid" of "<month>" shows "<verdict>"

    Examples:
      | path                | months            | tops      | catch-ups       | top 2026 | month         | verdict      |
      | /fr/recommandations | Mes recos du mois | Mes tops  | Mes rattrapages | Top 2026 | Novembre 2026 | Coup de cœur |
      | /en/recommendations | My monthly picks  | My tops   | My catch-ups    | 2026 top | November 2026 | Favorite     |

  Scenario: A fan does not move the page of a phone
    Given the viewport is 390 by 844 pixels
    When I open "/fr/recommandations"
    And I scroll the page by 20 pixels
    And I open the tab "Mes tops"
    Then the film ranked 1 of "Top 2026" is "Digger"
    And the page is still scrolled by 20 pixels

  Scenario: Tops and catch-ups share the year
    When I open "/fr/recommandations#2026"
    And I click the button "Année précédente"
    And I open the tab "Mes rattrapages"
    Then the wheel "Année" reads "2025"
    And the film ranked 1 of "Rattrapages 2025" is "La La Land"
    When I click the button "Année suivante"
    And I open the tab "Mes tops"
    Then the wheel "Année" reads "2026"

  Scenario: Open a part with the keyboard
    When I open "/fr/recommandations"
    And I press "Enter" on the tab "Mes tops"
    Then the tab "Mes tops" is open
    And the tab "Mes tops" has the focus

  Scenario Outline: The anchor <anchor> opens its part
    When I open "/fr/recommandations<anchor>"
    Then the tab "<tab>" is open

    Examples:
      | anchor            | tab               |
      | #2026-11          | Mes recos du mois |
      | #2025             | Mes tops          |
      | #rattrapages-2025 | Mes rattrapages   |
      | #rattrapages-1999 | Mes recos du mois |

  Scenario: A link followed on the page opens its part
    When I open "/fr/recommandations"
    And the address changes to "#rattrapages-2025"
    Then the tab "Mes rattrapages" is open
    And the heading "Mes rattrapages 2025" lands right below the header

  Scenario: The fans do not move when I prefer reduced motion
    Given I prefer reduced motion
    When I open "/fr/recommandations"
    And I open the tab "Mes tops"
    Then the films fade in without moving
    And the fan of "Mes tops" opens at once

  Scenario Outline: The fans stand on the left of a wide screen
    Given the viewport is <width> pixels wide
    When I open "/fr/recommandations#2026"
    Then the tabs stand one above the other, left of "Top 2026"
    And every poster of "Top 2026" is inside the screen

    Examples:
      | width |
      | 1001  |
      | 1440  |

  Scenario Outline: The fans stay on screen while I scroll, <height> pixels high
    Given the viewport is 1440 pixels wide and <height> pixels high
    When I open "/fr/recommandations#2026"
    Then the tabs are centred in the height of the window
    When I scroll to the list "Mes profils"
    Then the tabs are centred in the height of the window
    And every tab is whole on the screen, below the header
    When I open the tab "Mes rattrapages"
    Then the tab "Mes rattrapages" is open
    And the heading "Mes rattrapages 2026" lands right below the header

    Examples:
      | height |
      | 600    |
      | 720    |
      | 900    |

  Scenario Outline: The fans stay whole at the end of the page, <height> pixels high
    Given the viewport is 1440 pixels wide and <height> pixels high
    When I open "/fr/recommandations#2026"
    And I scroll to the end of the page
    Then every tab is whole on the screen, below the header
    And the tabs stop above the footer

    Examples:
      | height |
      | 700    |
      | 900    |

  Scenario Outline: The profiles close the part on the right of the fans
    When I open "/fr/recommandations<anchor>"
    Then the section "Mes profils" is right of the tabs

    Examples:
      | anchor            |
      |                   |
      | #2026             |
      | #rattrapages-2026 |

  Scenario Outline: The fans stay in a row above the lists at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/recommandations#2026"
    Then the tabs stand side by side, above "Top 2026"

    Examples:
      | width |
      | 375   |
      | 1000  |

  Scenario Outline: Share a direct link to a year at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/recommandations#2025"
    Then the film ranked 1 of "Top 2025" is "Life of Chuck"
    And the wheel "Année" reads "2025"
    And the heading "Mon top 2025" lands right below the header

    Examples:
      | width |
      | 390   |
      | 1440  |

  Scenario Outline: The page<anchor> at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/recommandations<anchor>"
    Then the page does not scroll horizontally
    And the page has no accessibility violations

    Examples:
      | width | anchor            |
      | 320 |  |
      | 320 | #2026 |
      | 320 | #rattrapages-2026 |
      | 375 |  |
      | 375 | #2026 |
      | 375 | #rattrapages-2026 |
      | 1440 |  |
      | 1440 | #2026 |
      | 1440 | #rattrapages-2026 |
