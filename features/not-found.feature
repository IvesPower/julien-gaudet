Feature: Page not found
  An unknown URL shows a 404 page in the visitor's language.

  Scenario Outline: Unknown page in a known language
    When I open "<path>"
    Then the response status is 404
    And the main heading is "404"
    And the page title is "<title> · Julien Gaudet"
    And the page language is "<lang>"

    Examples:
      | path     | title            | lang |
      | /fr/nope | Page introuvable | fr   |
      | /en/nope | Page not found   | en   |

  Scenario: Unknown page without a language
    Given my browser language is "en"
    When I open "/nope"
    Then the URL path is "/en/nope"
    And the response status is 404
    And the main heading is "404"

  Scenario Outline: The 404 page is complete without JavaScript
    When I fetch the raw HTML of "<path>"
    Then the raw response status is 404
    And the raw HTML has the language "<lang>"
    And the raw HTML has the main heading "404"
    And the raw HTML has the title "<title> · Julien Gaudet"

    Examples:
      | path                 | title            | lang |
      | /fr/nope             | Page introuvable | fr   |
      | /en/nope             | Page not found   | en   |
      | /fr/projets/anything | Page introuvable | fr   |
      | /en/talks/anything   | Page not found   | en   |

  Scenario: The 404 page itself is not indexed
    When I fetch the raw HTML of "/fr/introuvable"
    Then the raw response status is 404
    And the raw HTML has the robots meta "noindex"

  Scenario: A dotted URL gets the static 404
    When I fetch the raw HTML of "/wp-login.php"
    Then the raw response status is 404
    And the raw HTML has the main heading "Page introuvable"
    And the raw HTML has the title "Page introuvable"

  @fixture-feed
  Scenario Outline: The 404 shows the last film I watched
    When I open "<path>"
    Then the main heading is "404"
    And the page contains "<joke>"
    And the page has a link "Avengers: Doomsday" to "https://letterboxd.com/ivespower/film/avengers-doomsday/"
    And the image "<poster>" is visible
    And the page contains "<rating>"
    And the page contains "<stamp>"
    And the page contains "<seat>"
    And the page contains "<watched>"
    And the page has a link "<home>" to "<homePath>"
    And the page has no accessibility violations

    Examples:
      | path     | joke                                     | poster                        | rating             | stamp           | seat              | watched                   | home               | homePath |
      | /fr/nope | Cette page n'existe pas. Ce film, si.    | Affiche de Avengers: Doomsday | Note : 2 sur 5     | Déconseillé     | Rang 4 · Place 04 | Vu le 19 décembre 2026    | Retour à l'accueil | /fr      |
      | /en/nope | This page doesn't exist. This film does. | Poster of Avengers: Doomsday  | Rating: 2 out of 5 | Not recommended | Row 4 · Seat 04   | Watched December 19, 2026 | Back to home       | /en      |

  @fixture-feed
  Scenario: The ticket needs no JavaScript
    When I fetch the raw HTML of "/fr/nope"
    Then the raw HTML contains "Avengers: Doomsday"

  @fixture-feed
  Scenario Outline: The 404 at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/nope"
    Then the page does not scroll horizontally

    Examples:
      | width |
      | 375   |
      | 1280  |

  @fixture-feed
  Scenario: The ticket tilts under the mouse and comes back flat
    When I open "/fr/nope"
    And I move the mouse to the top-left corner of the ticket "Le dernier film que j'ai vu"
    Then the ticket "Le dernier film que j'ai vu" is tilted
    When I move the mouse away from the ticket
    Then the ticket "Le dernier film que j'ai vu" is flat

  @fixture-feed
  Scenario: The ticket eases into its tilt when the mouse enters by a corner
    When I open "/fr/nope"
    And the mouse enters the ticket "Le dernier film que j'ai vu" by its top-left corner
    Then the ticket "Le dernier film que j'ai vu" is still turning

  @fixture-feed
  Scenario: The ticket does not wobble when the mouse is near its edge
    When I open "/fr/nope"
    And I move the mouse to the very corner of the ticket "Le dernier film que j'ai vu"
    Then the ticket "Le dernier film que j'ai vu" stays tilted

  @fixture-feed
  Scenario: The ticket stays flat with reduced motion
    Given I prefer reduced motion
    When I open "/fr/nope"
    And I move the mouse to the top-left corner of the ticket "Le dernier film que j'ai vu"
    Then the ticket "Le dernier film que j'ai vu" is flat
