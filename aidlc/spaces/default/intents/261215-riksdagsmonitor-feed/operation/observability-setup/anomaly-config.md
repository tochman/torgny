# Unusual behaviour

No automatic detection, because there is too little use to know what is normal. Look at these once a week, with the list in `261215-editor-tool/operation/observability-setup/anomaly-config.md`:

| Signal | Normal | Look closer when |
|---|---|---|
| Last read of Riksdagsmonitor | Within the last hour, once its feed is live | It is older than three hours |
| Failed fetches | None | The same one stays for days, or many come at once: the feed's format may have changed |
| Refused notifications in the log of `feed` | Four an hour from the monitor: `no source` | Many with `wrong signature` or `wrong time`: the secrets differ, or somebody is trying |
| New analyses | A few on days when the Riksdag works | None for a week while Riksdagsmonitor publishes |
