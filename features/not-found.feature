Feature: Page not found
  An unknown URL shows a 404 page in the visitor's language.

  Scenario Outline: Unknown page in a known language
    When I open "<path>"
    Then the response status is 404
    And the main heading is "<heading>"
    And the page language is "<lang>"

    Examples:
      | path    | heading          | lang |
      | /fr/nope | Page introuvable | fr   |
      | /en/nope | Page not found   | en   |

  Scenario: Unknown page without a language
    Given my browser language is "en"
    When I open "/nope"
    Then the URL path is "/en/nope"
    And the response status is 404
    And the main heading is "Page not found"

  Scenario Outline: The 404 page is complete without JavaScript
    When I fetch the raw HTML of "<path>"
    Then the raw response status is 404
    And the raw HTML has the language "<lang>"
    And the raw HTML has the main heading "<heading>"
    And the raw HTML has the title "<heading> · Julien Gaudet"

    Examples:
      | path                 | heading          | lang |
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
