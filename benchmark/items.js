/**
 * My PR 종목 목록. My PR 페이지(benchmark.js)와 운동 일지(log.js)가 함께 쓴다.
 * 종목을 추가·수정할 때는 이 파일만 고친다.
 */
var BENCHMARKS = [
    {
        id: 'strength',
        title: 'Strength',
        items: [
            '1RM Back Squat', '1RM Bench Press', '1RM Clean & Jerk', '1RM Deadlift',
            '1RM Front Squat', '1RM Hang Power Clean', '1RM Hang Power Snatch',
            '1RM Hang Squat Clean', '1RM Hang Squat Snatch', '1RM Overhead Squat',
            '1RM Power Clean', '1RM Power Snatch', '1RM Push Jerk', '1RM Push Press',
            '1RM Shoulder Press', '1RM Split Jerk', '1RM Squat Clean', '1RM Squat Snatch',
            '1RM Thruster', '1RM Weighted Pull-up'
        ]
    },
    {
        id: 'repmax',
        title: 'Rep Max',
        items: [
            '3RM Back Squat', '3RM Deadlift', '3RM Front Squat',
            '5RM Back Squat', '5RM Deadlift', '5RM Front Squat'
        ]
    },
    {
        id: 'gymnastics',
        title: 'Gymnastics',
        items: [
            '30 Muscle-ups For Time',
            'Max Bar Muscle-ups', 'Max Chest-to-Bar Pull-ups', 'Max Double-Unders',
            'Max Handstand Hold (Free)', 'Max Handstand Hold (Wall)',
            'Max Handstand Push-ups', 'Max Handstand Push-ups (Strict)',
            'Max L-Sit Hold', 'Max Muscle-ups', 'Max Muscle-ups (Strict)',
            'Max Pull-ups', 'Max Pull-ups (Strict)', 'Max Toes-to-Bar'
        ]
    },
    {
        id: 'cardio',
        title: 'Cardio',
        items: [
            'Bike 50 Cal',
            'Row 100m', 'Row 250m', 'Row 500m', 'Row 1000m', 'Row 2000m', 'Row 3000m', 'Row 5K',
            'Run 100m', 'Run 200m', 'Run 400m', 'Run 800m', 'Run 1 Mile', 'Run 2 Miles', 'Run 5k', 'Run 10K',
            'Run Row Run Rx', 'Run Row Run Scaled', 'Run Row Run Sprint'
        ]
    },
    {
        id: 'wod',
        title: 'WOD',
        items: [
            'Abbate', 'Adambrown', 'Adrian', 'Alec', 'Alexander', 'Amanda', 'Andi', 'Andy', 'Angie', 'Annie',
            'Arnie', 'Artie',
            'Badger', 'Barbara', 'Barbara Ann', 'Barraza', 'Bell', 'Bert', 'Big Sexy', 'Blake', 'Bowen',
            'Bradley', 'Bradshaw', 'Brehm', 'Brenton', 'Brian', 'Bruck', 'Bulger', 'Bull', 'Buriak',
            'Cameron', 'Candy', 'Capoot', 'Carse', 'CHAD1000x', 'Chelsea', 'Cindy', 'City 100', 'Clovis',
            'Coe', 'Coffey', 'Coffland', 'Collin', 'Crain', 'CrossFit Total',
            'Dae Han', 'Dallas 5', 'Daniel', 'Danny', 'Del', 'Desforges', 'DG', 'Diane', 'Dobogai',
            'Dominic J. Hall', 'Donny', 'Dork', 'Dragon', 'Drew', 'DT', 'Dunn', 'DVB',
            'Elizabeth', 'Ellen', 'Emily', 'Erin', 'Estrada', 'Eva', 'Eva Strong',
            'Falkel', 'Feeks', 'FERN', 'Fight Gone Bad', 'Filthy 50', 'Finseth', 'Foo', 'Forrest',
            'Fournier', 'Fran', 'Freestyle Diane',
            'Gage', 'Gale Force', 'Gallant', 'Garbo', 'Garrett', 'Gator', 'Gaza', 'GHD Annie', 'Glen',
            'Goose', 'Grace', 'Grettel', 'Griff', 'Gwen',
            'Hall', 'Hamilton', 'Hammer', 'Hammy', 'Hansen', 'Harper', 'Havana', 'Heavy Grace', 'Helen',
            'Helton', 'Hidalgo', 'Hildy', 'Holbrook', 'Holleyman', 'Hollywood', 'Hoover', 'Hope',
            'Hortman', 'Horton', 'Hotshots 19',
            'Ingrid', 'Isabel',
            'J.J.', 'Jack', 'Jackie', 'Jag 28', 'Jared', 'Jason', 'JBo', 'Jennifer', 'Jenny', 'Jerry',
            'Johnson', 'Jonathon Farmer', 'Jorge', 'Josh', 'Josh-O', 'Joshie', 'Josie', 'JT', 'Justin',
            'K27', 'Karen', 'Kelly', 'Kelly Brown', 'Kerrie', 'Kev', 'Kevin', 'Klepto', 'Kutschbach',
            'L1 Benchmark', 'Ladder Nancy', 'Lane', 'Larry', 'Laura', 'Ledesma', 'Lee', 'Leehan', 'Liam',
            'Linda', 'Locke', 'Loredo', 'Lorenzo', 'Luce', 'Luke', 'Lumberjack 20', 'Lyla', 'Lynne',
            'Maggie', 'Maloney', 'Manion', 'Manuel', 'Marco', 'Marguerita', 'Marston', 'Martin', 'Mary',
            'Matt 16', 'Maupin', 'Maxton', 'McCartney', 'McCluskey', 'McGhee', 'Meadows', 'Michael',
            'Miron', 'Monti', 'Moon', 'Moore', 'Morrison', 'Mr. Joshua', 'Muller', 'Murph',
            'Nancy', 'Nasty Girls', 'Nasty Girls V2', 'Nate', 'Ned', 'Nick', 'Nickman', 'Nicole',
            'Northrup', 'Nukes', 'Nunez', 'Nutts',
            'ODA 7313', 'Omar', 'Otis', 'Ozzy',
            'Partner Kelly', 'Pat', 'Paul', 'Paul Pena', 'Peyton', 'Pheezy', 'Pike', 'Pikey', 'PK',
            'Power Amanda',
            'Rahoi', 'Ralph', 'Randy', 'Rankel', 'Ren\u00e9', 'Rich', 'Ricky', 'Riley', 'RJ', 'Robbie',
            'Rocket', 'Roney', 'Roy', 'Ryan', 'Ryan Comas', 'Ryan SO',
            'Santiago', 'Santora', 'Schmalls', 'Scooter', 'Scotty', 'Sean', 'Servais', 'Severin', 'Sham',
            'Shawn', 'Ship', 'Sisson', 'Small', 'Smykowski', 'Spehar', 'Stephen', 'Strange',
            'Strict Elizabeth',
            'T', 'T.J.', 'T.U.P.', 'Tabata Something Else', 'Tabata This!', 'Tama', 'Taylor', 'Terry',
            'The Chief', 'The Don', 'The Ghost', 'The Lyon', 'The Other Total', 'The Seven', 'Thompson',
            'Tiff', 'Time Priority Angie', 'Timothy Helton', 'TK', 'Tom', 'Tommy V', 'Topsy', 'TPT9000',
            'Triple Deuce', 'Tully', 'Tumilson', 'Twelve Days of Christmas', 'Tyler',
            'Viola',
            'Wade', 'Walsh', 'War Frank', 'Weaver', 'Wes', 'Wesley', 'Weston', 'White', 'Whitt',
            'Whitten', 'Willy', 'Wilmot', 'Wittman', 'Woehlke', 'Wood', 'Wyk',
            'Yeti',
            'Zembiec', 'Zeus', 'Zimmerman'
        ]
    }
];
