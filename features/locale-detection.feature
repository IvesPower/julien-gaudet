Feature: Language detection
  Only the root URL picks a language for the visitor. A URL that already
  carries a language keeps it.

  Scenario Outline: The root URL follows the browser language
    Given my browser language is "<header>"
    When I open "/"
    Then the URL path is "<path>"

    Examples:
      | header       | path |
      | en           | /en  |
      | en-GB        | /en  |
      | fr-FR        | /fr  |
      | fr-CA        | /fr  |
      | de           | /fr  |
      | de, en;q=0.8 | /en  |

  Scenario: A prefixed URL is never redirected to another language
    Given my browser language is "en"
    When I open "/fr/conferences"
    Then the URL path is "/fr/conferences"

  Scenario: Internal pathname in the wrong language
    When I open "/en/conferences"
    Then the URL path is "/en/talks"

  Scenario: Trailing slash
    When I open "/fr/conferences/"
    Then the URL path is "/fr/conferences"

  Scenario: An English pathname under the French locale is redirected
    When I open "/fr/talks"
    Then the URL path is "/fr/conferences"

  Scenario: An English sub-path under the French locale is a French 404
    When I open "/fr/talks/x"
    Then the response status is 404
    And the main heading is "404"
    And the page title is "Page introuvable · Julien Gaudet"
    And the page language is "fr"
