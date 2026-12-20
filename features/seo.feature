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
