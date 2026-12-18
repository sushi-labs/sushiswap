# Portfolio currency retention in Grafana

In Logs Drilldown, choose `service_name=sushiswap:web` and filter for
`action=portfolio_currency_`. To see selections by currency in Explore, set
the time range to the experiment dates and run this as an instant query.

```logql
sum by (selected_currency) (
  count_over_time({service_name="sushiswap:web"} |= "action=portfolio_currency_changed" [$__range])
)
```

The selector sends info logs through `sendDrilldownLog`. The server needs
`GRAFANA_LOKI_API_URL`. The action and currency fields are available in both
the log line and structured metadata.

| Action | When it fires |
| --- | --- |
| `portfolio_currency_viewed` | The display is ready on a Portfolio visit or after the primary wallet changes. Compare `selected_currency` with `displayed_currency` to find rate outages. |
| `portfolio_currency_opened` | The selector opens. |
| `portfolio_currency_changed` | The user chooses a different currency. `previous_currency` and `selected_currency` record the change. |
| `portfolio_currency_used` | A connected wallet starts displaying non-USD values, including after a successful rate retry. |
| `portfolio_currency_reset` | A connected wallet explicitly switches back to USD. A missing rate or a fresh browser defaulting to USD never fires this event. |

## Measure repeat use over 30 days

1. Count distinct `wallet_id` values with a `portfolio_currency_used` event.
2. Of those wallets, count the ones with use on at least two distinct
   `view_id` values and no `portfolio_currency_reset` during the experiment.
3. Divide the second count by the first. A reload or reconnect can qualify
   on the same day. A retry within one view cannot.

The viewed and used events share a random, in-memory `view_id`. Connected
events carry a stable hash of the primary wallet as `wallet_id`. The same
wallet counts once across browsers, even with cookies disabled. A shared
wallet counts once and separate wallets count separately. Disconnected
events omit the wallet ID. The currency preference stays local to each
browser. These events do not use Google Analytics or send raw addresses.
