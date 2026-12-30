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

  @local-build
  Scenario: A local build is closed to search engines
    When I fetch "/robots.txt"
    Then the response contains "Disallow: /"

  Scenario Outline: A shared page has its Open Graph tags
    When I open "<path>"
    Then the meta property "og:title" is "<title>"
    And the meta property "og:locale" is "<locale>"
    And the meta property "og:url" ends with "<path>"
    And the meta name "twitter:card" is "summary_large_image"

    Examples:
      | path            | title         | locale |
      | /fr/conferences | Conférences   | fr_FR  |
      | /en/talks       | Talks         | en_US  |
      | /fr             | Julien Gaudet | fr_FR  |

  Scenario Outline: Every page has a share image
    When I open "<path>"
    Then the "og:image" image answers as "image/png"

    Examples:
      | path                 |
      | /fr                  |
      | /en                  |
      | /fr/parcours         |
      | /en/experience       |
      | /fr/projets          |
      | /en/projects         |
      | /fr/photo            |
      | /en/photo            |
      | /fr/conferences      |
      | /en/talks            |
      | /fr/podcast          |
      | /en/podcast          |
      | /fr/recommandations |
      | /en/recommendations |
      | /fr/mentions-legales |
      | /en/legal-notice     |

  Scenario Outline: The site has its own icons
    When I open "/fr"
    Then the "<rel>" icon answers as an image

    Examples:
      | rel              |
      | icon             |
      | apple-touch-icon |
