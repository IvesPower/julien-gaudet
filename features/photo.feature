Feature: Photo page
  Every photo from the content file is on the page, uncropped, with an anchor
  to share a direct link. On a phone, or without JavaScript, every photo is
  stacked; on a desktop with JavaScript, one photo fills the screen and a rail
  of thumbnails picks it.

  Scenario Outline: Browse the photos
    When I open "<path>"
    Then the main heading is "<heading>"
    And the page shows as many photos as the content file
    And every photo has a non-empty alternative text
    And the page contains "<copyright>"
    And the page has no accessibility violations

    Examples:
      | path      | heading              | copyright                              |
      | /fr/photo | Derrière l’objectif. | © Julien Gaudet, tous droits réservés. |
      | /en/photo | Behind the lens.     | © Julien Gaudet, all rights reserved.  |

  Scenario: Photos are never cropped on a phone
    Given the viewport is 390 pixels wide
    When I open "/fr/photo"
    Then the first portrait photo keeps its ratio
    And the first landscape photo keeps its ratio

  Scenario: Share a direct link to a photo
    When I open the photo page at the second photo's anchor
    Then the second photo is shown

  Scenario: Photos fit a phone screen
    Given the viewport is 390 pixels wide
    When I open "/fr/photo"
    Then the first photo fits the viewport width and keeps its ratio

  Scenario: The photos without JavaScript
    Then without JavaScript "/fr/photo" shows every photo and no button "Photo suivante"

  Scenario: Pick a photo in the rail
    When I open "/fr/photo"
    Then the shown photo is number 1
    And the shown photo's caption contains "Kirkjufell, Islande · 31 juillet 2023"
    And the counter reads "01 / 90"
    And every button "Photo précédente" is disabled
    When I pick thumbnail number 3
    Then the shown photo is number 3
    And the URL hash names photo number 3
    When I press "ArrowRight"
    Then the shown photo is number 4
    When I press "ArrowUp"
    Then the shown photo is number 3

  Scenario: An anchor opens its photo
    When I open the photo page at the last photo's anchor
    Then the shown photo is the last one
    And every button "Photo suivante" is disabled
    And the selected thumbnail is centred in the rail

  Scenario: The shown photo is never cropped
    When I open "/fr/photo"
    Then the shown photo is contained in its frame

  Scenario: Only the shown photo loads in full size
    When I open "/fr/photo"
    Then at most 4 full-size photos are loaded

  Scenario Outline: The photo page at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/en/photo"
    Then the page does not scroll horizontally
    And the page has no accessibility violations

    Examples:
      | width |
      | 390   |
      | 1440  |

  Scenario: The wheel over the rail changes the photo, not the page
    When I open "/fr/photo"
    And I turn the wheel down once over the rail
    Then the shown photo is number 2
    And the page has not scrolled

  Scenario: Drag the rail
    When I open "/fr/photo"
    And I drag the rail up by 300 pixels
    Then the shown photo is not number 1
    And the selected thumbnail is centred in the rail

  Scenario: Picking a thumbnail scrolls the rail smoothly
    When I open "/fr/photo"
    Then the shown photo is number 1
    When I watch the rail scroll
    And I pick thumbnail number 4
    Then the rail scrolls through several positions

  Scenario: The keyboard focus follows the photo in the rail
    When I open "/fr/photo"
    And I focus the selected thumbnail
    And I press "ArrowDown"
    Then the shown photo is number 2
    And the focused element is the selected thumbnail
