#!/bin/sh
# Copy dashboard, cards, packages and themes from this clone into /config, then check and restart.
set -e
cd "$(dirname "$0")/config"
mkdir -p /config/dashboards /config/www/gittel /config/packages /config/themes
cp dashboards/*.yaml /config/dashboards/
cp www/gittel/*.js www/gittel/*.json /config/www/gittel/
cp packages/*.yaml /config/packages/
cp themes/*.yaml /config/themes/
cp configuration.yaml /config/
ha core check && ha core restart
