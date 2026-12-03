====================================================
Level 2: Straight Lines with Harder Scales
====================================================

.. admonition:: What will be practised
    :class: note

    * Reading scales where each small division is worth a decimal, such as 0.4 or 0.01.
    * Plotting decimal values without the coordinates shown.
    * Straight lines that do **not** pass through the origin.
    * A straight line that slopes **down** (a negative gradient).
    * Drawing a **line of best fit** when the points are not exactly in a line.

.. admonition:: Line of best fit
    :class: hint

    | Real measurements are never perfect, so the points rarely sit exactly on a line.
    | A line of best fit is a single straight line with about the **same number of points above and below** it. It does not have to pass through every point.

----

Graph 2.1: A spring with a starting length
----------------------------------------------------

| *Year 7 Forces.* This time the **total length** of the spring was measured, not the extension.

.. activitygroup::
    :title: A spring with a starting length
    :reveal: answer

    .. graphing::
        :iv: Mass added
        :iv-unit: g
        :dv: Length of spring
        :dv-unit: cm
        :height: 9

        0, 10.0
        50, 11.5
        100, 13.0
        150, 14.5
        200, 16.0
        250, 17.5

    .. multichoice::

        Why does this straight line **not** pass through the origin?

        [x] The spring is already 10.0 cm long before any mass is added | Correct. The line starts at 10.0 cm on the vertical axis.
        [ ] The spring was broken | Incorrect. The spring stretches by the same amount each time, so it is working normally.
        [ ] The masses were not weighed | Incorrect. The masses are the IV values in the table.

    .. multichoice::

        Is the length of the spring directly proportional to the mass added?

        [x] No | Correct. The line is straight but it does not pass through the origin. 100 g gives 13.0 cm, but 200 g gives 16.0 cm, not 26.0 cm.
        [ ] Yes | Incorrect. Directly proportional graphs must pass through the origin.

    .. cloze::
        :instructions: Complete the trend statement using the first and last rows of the results table.

        As the mass added increases from 0 g to 250 g, the length of the spring @@increases|decreases@@ from @@10.0@@ cm to @@17.5@@ cm.

    .. cloze::

        #. The graph is a straight line, so the relationship is @@linear|non-linear@@.
        #. Every 50 g makes the spring @@1.5|10.0@@ cm longer.

    .. fillin::

        The length of the spring with no mass added is @@10.0@@ cm.
        Every 50 g added makes the spring @@1.5@@ cm longer.

----

Graph 2.2: Mass and volume of aluminium
----------------------------------------------------

| *Year 7 Properties of matter.* Blocks of aluminium of different volumes were weighed on an electronic balance.

.. activitygroup::
    :title: Mass and volume of aluminium
    :reveal: answer

    .. graphing::
        :iv: Volume
        :iv-unit: cm³
        :dv: Mass
        :dv-unit: g
        :line: bestfit
        :height: 8

        10, 27
        20, 54
        30, 81
        40, 108
        50, 135

    .. multichoice::

        Each small division on the vertical axis is worth 4 g. A point at 54 g sits:

        [x] Between the 52 g and 56 g lines | Correct. 54 g is halfway between two small divisions.
        [ ] On the 54 g line | Incorrect. With 4 g per small division, the lines are at 52 g and 56 g.
        [ ] On the 50 g line | Incorrect. Each small division is 4 g, so count up carefully from 40 g.

    .. cloze::
        :instructions: Complete the trend statement using the first and last rows of the results table.

        As the volume increases from 10 cm³ to 50 cm³, the mass @@increases|decreases@@ from @@27@@ g to @@135@@ g.

    .. cloze::

        #. As the volume of aluminium increases, the mass @@increases|decreases@@.
        #. The line passes through the origin, so mass is directly @@proportional|opposite@@ to volume.
        #. Every 1 cm³ of aluminium has a mass of @@2.7|27@@ g. This is the @@density|weight@@ of aluminium.

    .. fillin::

        A 40 cm³ block of aluminium has a mass of @@108@@ g.
        Reading from the line, a 25 cm³ block has a mass of @@67.5@@ g.

----

Graph 2.3: Voltage and current for a resistor
----------------------------------------------------

| *Year 8 Electricity.* The voltage across a resistor was increased and the current was read on an ammeter.

.. activitygroup::
    :title: Voltage and current
    :reveal: answer

    .. graphing::
        :iv: Voltage
        :iv-unit: V
        :dv: Current
        :dv-unit: A
        :line: bestfit
        :height: 10

        0, 0
        1.5, 0.10
        3.0, 0.21
        4.5, 0.29
        6.0, 0.41
        7.5, 0.50

    .. multichoice::

        Why are the points not all exactly on the line?

        [x] Small errors in reading the meters | Correct. Random errors spread the points a little above and below the true line.
        [ ] The resistor stopped working | Incorrect. The current still increases with the voltage.
        [ ] The line was drawn wrongly | Incorrect. A line of best fit does not need to pass through every point.

    .. multichoice::

        On this graph each cm on the current axis is worth 0.05 A. What is each small division worth?

        [x] 0.01 A | Correct. 0.05 A ÷ 5 small divisions = 0.01 A.
        [ ] 0.05 A | Incorrect. That is the value of a whole cm.
        [ ] 0.1 A | Incorrect. That is the value of 2 cm.

    .. cloze::
        :instructions: Complete the trend statement using the first and last rows of the results table.

        As the voltage increases from 0 V to 7.5 V, the current @@increases|decreases@@ from @@0@@ A to @@0.50@@ A.

    .. cloze::

        #. A line of @@best fit|point to point@@ has about the same number of points above and below it.
        #. As the voltage increases, the current @@increases|decreases@@ at a @@steady|changing@@ rate.
        #. The line passes through the origin, so current is directly proportional to @@voltage|resistance@@.

    .. fillin::

        A current of 0.29 A was measured at a voltage of @@4.5@@ V.
        Current is measured with an @@ammeter@@.
        Voltage is measured with a @@voltmeter@@.

----

Graph 2.4: Heating water
----------------------------------------------------

| *Year 8 Energy.* A beaker of water was heated on a hot plate and its temperature was measured every minute.

.. activitygroup::
    :title: Heating water
    :reveal: answer

    .. graphing::
        :iv: Time
        :iv-unit: min
        :dv: Temperature
        :dv-unit: °C
        :line: bestfit
        :zero: both
        :height: 9

        0, 22
        1, 29
        2, 37
        3, 43
        4, 51
        5, 58
        6, 65

    .. multichoice::

        Why does the temperature axis start at 20 °C instead of 0 °C?

        [x] All the temperatures are above 20 °C, so starting at 20 °C spreads the points out | Correct. The graph uses more of the paper, so it is easier to read.
        [ ] Water cannot be colder than 20 °C | Incorrect. Water can be much colder than 20 °C.
        [ ] It is a mistake | Incorrect. An axis does not have to start at 0 if the data starts well above 0.

    .. cloze::
        :instructions: Complete the trend statement using the first and last rows of the results table.

        As the time increases from 0 min to 6 min, the temperature @@increases|decreases@@ from @@22@@ °C to @@65@@ °C.

    .. cloze::

        #. The water started at room temperature, which was @@22|65@@ °C.
        #. As the time increases, the temperature @@increases|decreases@@ at a fairly @@steady|changing@@ rate.
        #. The hot plate transfers @@thermal|sound@@ energy to the water.

    .. fillin::

        After 4 minutes the temperature was @@51@@ °C.
        In 6 minutes the temperature rose by @@43@@ °C.
        That is about @@7@@ °C each minute.

----

Graph 2.5: Lowering a block into water
----------------------------------------------------

| *Year 7 Forces.* A metal block was hung from a spring balance (newton meter) and lowered into a beaker of water, 1 cm at a time. The reading on the spring balance was recorded.

.. activitygroup::
    :title: Lowering a block into water
    :reveal: answer

    .. graphing::
        :iv: Depth of block under water
        :iv-unit: cm
        :dv: Spring balance reading
        :dv-unit: N
        ::zero: both
        :height: 9

        0, 4.0
        1, 3.7
        2, 3.4
        3, 3.1
        4, 2.8
        5, 2.5

    .. multichoice::

        What type of gradient does the line have?

        [x] Negative | Correct. The line slopes down because the reading decreases as the block goes deeper.
        [ ] Positive | Incorrect. A positive gradient slopes up.
        [ ] Zero | Incorrect. A zero gradient is a flat line.

    .. multichoice::

        Why does the spring balance reading decrease?

        [x] The water pushes up on the block, and the push gets bigger as more of the block goes under | Correct. This upward push is called upthrust (or buoyancy).
        [ ] The block gets lighter because it dissolves | Incorrect. A metal block does not dissolve in water.
        [ ] The spring balance gets wet | Incorrect. Water on the spring balance would not change the reading in a steady way.

    .. cloze::
        :instructions: Complete the trend statement using the first and last rows of the results table.

        As the depth of the block under water increases from 0 cm to 5 cm, the spring balance reading @@decreases|increases@@ from @@4.0@@ N to @@2.5@@ N.

    .. cloze::

        #. The points make a @@straight|curved@@ line, so the relationship is @@linear|non-linear@@.
        #. Every 1 cm deeper, the reading goes down by @@0.3|1.0@@ N.
        #. The line does @@not pass|pass@@ through the origin.

    .. fillin::

        Before the block touched the water, the reading was @@4.0@@ N.
        When the block was 3 cm under water, the upward push of the water was @@0.9@@ N.
