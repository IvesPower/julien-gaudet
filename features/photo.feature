Feature: Photo page
  Every photo from the content file is on the page, uncropped, with an anchor
  to share a direct link. Without JavaScript every photo is stacked; with it,
  one photo fills the screen, in an order shuffled on every visit, and a rail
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

  Scenario: Without JavaScript, the stacked photos fit a phone and keep their ratio
    Then without JavaScript at 390 pixels "/fr/photo" stacks photos that fit and keep their ratio

  Scenario: Share a direct link to a photo
    When I open the photo page at the second photo's anchor
    Then the second photo is shown

  Scenario: The photos without JavaScript
    Then without JavaScript "/fr/photo" shows every photo and no button "Photo suivante"

  Scenario: Two visits in a row land on different photos
    When I open "/fr/photo"
    And I note the shown photo
    And I reload the page
    Then the shown photo is not the noted one

  Scenario: The rail follows the shuffled order
    When I open "/fr/photo"
    Then the counter reads "01 / 90"
    And the shown photo is the one at position 1 in the rail
    When I press "ArrowLeft"
    Then the counter reads "90 / 90"
    And the shown photo is the one at position 90 in the rail
    When I press "ArrowRight"
    Then the counter reads "01 / 90"

  Scenario: A shared link opens its photo
    When I open the photo page at the second photo's anchor
    Then the second photo is shown
    And the counter reads "01 / 90"
    And the shown photo's caption contains "Osaka, Japon"

  Scenario: Picking a thumbnail updates the address
    When I open "/fr/photo"
    And I pick the thumbnail at position 3
    Then the shown photo is the one at position 3 in the rail
    And the URL hash names the shown photo

  Scenario: The skip link keeps the photo
    When I open "/fr/photo"
    And I note the shown photo
    And I follow the skip link "Aller au contenu" with the keyboard
    Then the shown photo is the noted one

  Scenario: Random picks another photo
    When I open "/fr/photo"
    And I note the shown photo
    And I click the button "Photo au hasard"
    Then the shown photo is not the noted one

  Scenario: The shown photo is never cropped
    When I open "/fr/photo"
    Then the shown photo is contained in its frame

  Scenario: Only the shown photo loads in full size
    When I open "/fr/photo"
    Then at most 2 full-size photos are loaded

  Scenario Outline: The photo page at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/en/photo"
    Then the page does not scroll horizontally
    And the page has no accessibility violations

    Examples:
      | width |
      | 390   |
      | 1440  |

  Scenario Outline: The caption keeps room to be read at <width> pixels
    Given the viewport is <width> by <height> pixels
    When I open "/fr/photo"
    Then the shown photo's caption is at least 220 pixels wide
    And the caption and the controls do not overlap
    And the page does not scroll horizontally

    Examples:
      | width | height |
      | 761   | 1024   |
      | 820   | 1180   |
      | 1024  | 768    |
      | 1200  | 800    |
      | 1201  | 800    |
      | 1440  | 900    |

  Scenario: The photo page links to Instagram
    When I open "/fr/photo"
    Then the page has a link "Instagram" to "https://www.instagram.com/ives_power/"

  Scenario Outline: The rail has no empty space at its ends at <width> pixels
    Given the viewport is <width> pixels wide
    When I open "/fr/photo"
    Then the first thumbnail starts at the start of the rail
    When I press "ArrowLeft"
    Then the last thumbnail ends at the end of the rail

    Examples:
      | width |
      | 390   |
      | 1440  |

  Scenario: Away from the ends, the selected thumbnail is centred
    When I open "/fr/photo"
    And I pick the thumbnail at position 10
    Then the selected thumbnail is centred in the rail

  Scenario: Picking a thumbnail scrolls the rail smoothly
    When I open "/fr/photo"
    Then the shown photo is the one at position 1 in the rail
    When I watch the rail scroll
    And I pick the thumbnail at position 4
    Then the rail scrolls smoothly, uninterrupted

  Scenario: The keyboard focus follows the photo in the rail
    When I open "/fr/photo"
    And I focus the selected thumbnail
    And I press "ArrowDown"
    Then the shown photo is the one at position 2 in the rail
    And the focused element is the selected thumbnail

  Scenario: Before the script runs, the page already shows the single-photo frame
    When I open "/fr/photo" with its scripts blocked
    Then no photo is visible
    And the loading indicator is visible

  Scenario: The first photo starts loading before the scripts run
    When I open "/fr/photo" with its scripts blocked
    Then a single full-size photo has been requested

  Scenario: A shared photo starts loading before the scripts run
    When I open the second photo's anchor with the page's scripts blocked
    Then a single full-size photo has been requested
    And the first full-size photo requested is the second one

  Scenario: The photo that starts loading first is the one shown
    When I open "/fr/photo"
    Then the shown photo is loaded
    And the first full-size photo requested is the shown one

  Scenario: The rail does not move when the scripts take over
    Given the viewport is 1440 pixels wide
    Then the rail of "/fr/photo" has the same place before and after the scripts run

  Scenario: The loading indicator goes away once the photo is there
    When I open "/fr/photo"
    Then the loading indicator disappears
    And the shown photo is loaded

  Scenario: The next photo is fetched in advance
    When I open "/fr/photo"
    And the loading indicator disappears
    Then the next photo in the rail has been requested

  Scenario: The photo changes on its own every 10 seconds
    Given the clock is under test control
    When I open "/fr/photo"
    And the loading indicator disappears
    And 10 seconds pass
    Then the counter reads "02 / 90"
    And the URL has no photo anchor

  Scenario: Pause and play
    Given the clock is under test control
    When I open "/fr/photo"
    And the loading indicator disappears
    Then the button "Lecture automatique" is pressed
    When I click the button "Lecture automatique"
    Then the button "Lecture automatique" is not pressed
    When 60 seconds pass
    Then the counter reads "01 / 90"

  Scenario: Reading a photo holds the slideshow
    Given the clock is under test control
    When I open "/fr/photo"
    And the loading indicator disappears
    And I hover the shown photo
    And 60 seconds pass
    Then the counter reads "01 / 90"

  Scenario: A shared link starts paused
    When I open the photo page at the second photo's anchor
    Then the button "Lecture automatique" is not pressed

  Scenario: An unknown anchor starts the slideshow
    When I open "/fr/photo#nope"
    Then the button "Lecture automatique" is pressed

  Scenario: A hidden tab holds the slideshow
    Given the clock is under test control
    When I open "/fr/photo"
    And the loading indicator disappears
    And the tab is hidden for 120 seconds then shown again
    Then the counter reads "01 / 90"

  Scenario: The wheel scrolls the rail without changing the photo
    When I open "/fr/photo"
    And I turn the wheel down once over the rail
    Then the rail has scrolled
    And the counter reads "01 / 90"

  Scenario: The rail stays where the visitor scrolled it
    Given the clock is under test control
    When I open "/fr/photo"
    And the loading indicator disappears
    And the clock stops
    And I turn the wheel down once over the rail
    And 2 seconds pass
    Then the rail has not jumped back
    And the counter reads "01 / 90"
    When I press "ArrowRight"
    Then the counter reads "02 / 90"
    And the rail has not jumped back

  Scenario: On a phone, the photo, the strip and the controls
    Given the viewport is 390 pixels wide
    When I open "/fr/photo"
    Then one photo is shown
    And the rail is a horizontal strip under the caption
    And the controls are under the strip
    And the page does not scroll horizontally

  Scenario: Tapping a thumbnail of the strip
    Given the viewport is 390 pixels wide
    When I open "/fr/photo"
    And I pick the thumbnail at position 3
    Then the shown photo is the one at position 3 in the rail

  Scenario: Swiping the photo
    Given the viewport is 390 pixels wide
    When I open "/fr/photo"
    And I swipe the photo to the left
    Then the counter reads "02 / 90"

  Scenario: A photo that fails to load does not stop the slideshow
    Given the clock is under test control
    And full-size photos fail to load
    When I open "/fr/photo"
    And the loading indicator disappears
    And 10 seconds pass
    Then the counter reads "02 / 90"

  Scenario: Scrolling the rail restarts the time line only a few times
    When I open "/fr/photo"
    And the loading indicator disappears
    And 20 wheel events reach the rail at once
    Then the time line restarted at most 3 times

  Scenario: Play after a pause gives the photo a full 10 seconds
    Given the clock is under test control
    When I open "/fr/photo"
    And the loading indicator disappears
    And 8 seconds pass
    And I click the button "Lecture automatique"
    And I click the button "Lecture automatique"
    And 6 seconds pass
    Then the counter reads "01 / 90"

  Scenario: The slideshow does not move the keyboard focus
    Given the clock is under test control
    When I open "/fr/photo"
    And the loading indicator disappears
    And I focus the selected thumbnail
    And 10 seconds pass
    Then the counter reads "02 / 90"
    And the focused element is the thumbnail at position 1

  Scenario: The loading indicator sits on the photo, centred
    Given full-size photos never finish loading
    When I open "/fr/photo" without waiting for its photo
    Then the loading indicator is inside the shown photo, centred on it
    And the loading indicator shows only after a short delay

  Scenario Outline: The icon of the button "<button>" is centred
    When I open "/fr/photo"
    Then the icon of the button "<button>" is centred

    Examples:
      | button              |
      | Lecture automatique |
      | Photo au hasard     |

  Scenario: The rail has the site's scrollbar
    When I open "/fr/photo"
    Then the navigation "Vignettes" has the site's scrollbar

  Scenario: Clicking the photo opens it full page
    When I open "/fr/photo"
    And I note the shown photo
    And I click the shown photo
    Then the full page shows the noted photo
    And the full-page photo fits above its controls
    And the page behind does not scroll
    And the page has no accessibility violations

  Scenario: The keyboard opens the full page and gets its focus back
    When I open "/fr/photo"
    And I focus the button "Voir en pleine page"
    And I press "Enter"
    Then the full page is open
    When I press "Escape"
    Then the full page is closed
    And the focused element is the button "Voir en pleine page"
    And the page behind scrolls again

  Scenario: Changing photo in full page
    When I open "/fr/photo"
    And I click the shown photo
    And I press "ArrowRight"
    Then the counter reads "02 / 90"
    When I click the button "Fermer la pleine page"
    Then the full page is closed
    And the shown photo is the one at position 2 in the rail

  Scenario: Clicking outside the photo closes the full page
    When I open "/fr/photo"
    And I click the shown photo
    And I click beside the full-page photo
    Then the full page is closed

  Scenario: The slideshow goes on in full page
    Given the clock is under test control
    When I open "/fr/photo"
    And the loading indicator disappears
    And I click the shown photo
    And the full-page photo has arrived
    And the page still believes the mouse is on its photo
    And 10 seconds pass
    Then the counter reads "02 / 90"

  Scenario: On a phone, swipes in full page
    Given the viewport is 390 pixels wide
    When I open "/fr/photo"
    And I swipe the photo to the left
    Then the full page is closed
    And the counter reads "02 / 90"
    When I tap the shown photo
    Then the full page is open
    And the full-page photo fits above its controls
    And the full-page counter holds on one line
    When I swipe the full-page photo down
    Then the full page is closed

  Scenario: A double-click on the photo leaves the full page open
    When I open "/fr/photo"
    And I double-click the shown photo
    Then the full page is open

  Scenario: The full page keeps gestures and the close button clear of the photo
    When I open "/fr/photo"
    And I click the shown photo
    Then the full page leaves only pinch-zoom to the browser
    And the full-page photo stays below the close button

  Scenario: Opening the full page shows a loader until its photo arrives
    Given full-size photos never finish loading
    When I open "/fr/photo" without waiting for its photo
    And I open the full page with its button
    Then the full page shows its loader and no photo yet

  Scenario: The next photo in full page shows a loader, never the previous photo
    When I open "/fr/photo"
    And I open the full page with its button
    And the full-page photo has arrived
    And full-size photos now never finish loading
    And I press "ArrowRight"
    Then the full page shows its loader and no photo yet
    And the full page is loading the photo at position 2 in the rail

  Scenario: In full page, the next photo is fetched in advance
    When I open "/fr/photo"
    And I open the full page with its button
    And the full-page photo has arrived
    Then the photo at position 2 in the rail has been requested at full-page size

  Scenario: The full page shows the time left
    When I open "/fr/photo"
    And I open the full page with its button
    And the full-page photo has arrived
    Then the full page shows its time line at the bottom of the screen
    When I click the button "Lecture automatique" in the full page
    Then the full page has no time line

  Scenario: Opening the full page gives the photo its full time again
    Given the clock is under test control
    When I open "/fr/photo"
    And the loading indicator disappears
    And 8 seconds pass
    And I click the shown photo
    And the full-page photo has arrived
    And 6 seconds pass
    Then the counter reads "01 / 90"

  Scenario: Closing the full page gives the photo its full time again
    Given the clock is under test control
    When I open "/fr/photo"
    And the loading indicator disappears
    And I click the shown photo
    And the full-page photo has arrived
    And 8 seconds pass
    And I click the button "Fermer la pleine page"
    And the mouse leaves the photo
    And 6 seconds pass
    Then the counter reads "01 / 90"

  Scenario: With reduced motion, the slideshow goes on without a time line
    Given I prefer reduced motion
    When I open "/fr/photo"
    And the loading indicator disappears
    Then the button "Lecture automatique" is pressed
    And no time line is visible
    When I open the full page with its button
    And the full-page photo has arrived
    Then the button "Lecture automatique" is pressed in the full page
    And no time line is visible

  Scenario Outline: The preview of a photo is cheap to draw on "<path>"
    When I open "<path>"
    Then the photos have a preview without a blur filter

    Examples:
      | path            |
      | /fr             |
      | /fr/photo       |
      | /fr/conferences |
