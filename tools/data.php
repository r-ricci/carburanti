#!/usr/bin/env php
<?php

// https://www.mimit.gov.it/images/exportCSV/prezzo_alle_8.csv
// https://www.mimit.gov.it/images/exportCSV/anagrafica_impianti_attivi.csv

function fetch_csv($url) {
    $data = file_get_contents($url);
    if ($data === false) {
        exit(1);
    }
    return explode("\n", $data);
}

foreach (fetch_csv("https://www.mimit.gov.it/images/exportCSV/anagrafica_impianti_attivi.csv") as $line) {
    echo $line . PHP_EOL;
}

?>
