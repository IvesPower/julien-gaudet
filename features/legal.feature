Feature: Legal notice
  The legal notice names the publisher, how to reach him and the host.

  Scenario Outline: Read the legal notice
    When I open "<path>"
    Then the main heading is "<heading>"
    And the page contains "Vercel Inc."
    And the page contains "<data>"
    And the page contains "Resend"
    And the page contains "<covers>"
    And the page contains "<analytics>"
    And the page contains "This product uses the TMDB API but is not endorsed or certified by TMDB."
    And the page has a link "TMDB" to "https://www.themoviedb.org"
    And the page has a link to "mailto:julien.gaudet.iv@gmail.com"
    And the page has no accessibility violations

    Examples:
      | path                 | heading          | data                 | analytics            | covers |
      | /fr/mentions-legales | Mentions légales | Données personnelles | Vercel Web Analytics | des pages Recommandations et Podcast appartiennent à leurs ayants droit |
      | /en/legal-notice     | Legal notice     | Personal data        | Vercel Web Analytics | on the Recommendations and Podcast pages belong to their rights holders |
