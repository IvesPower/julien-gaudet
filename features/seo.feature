Feature: Search and sharing
  Google finds the site and knows whose it is.

  Scenario Outline: The home page describes Julien
    When I open "<path>"
    Then the meta description is "<description>"
    And the page has a "Person" JSON-LD with sameAs "https://github.com/IvesPower"

    Examples:
      | path | description                                                                                             |
      | /fr  | Julien Gaudet, développeur front chez AXA France. Conférences, photographie et le podcast Pizza Ananar. |
      | /en  | Julien Gaudet, front-end developer at AXA France. Talks, photography and the Pizza Ananar podcast.      |

  Scenario: The sitemap lists the pages in both languages
    When I fetch "/sitemap.xml"
    Then the response contains "/en/talks"
    And the response contains "/fr/mentions-legales"
    And the response contains 'hreflang="x-default"'

  Scenario: A local build is closed to search engines
    When I fetch "/robots.txt"
    Then the response contains "Disallow: /"
