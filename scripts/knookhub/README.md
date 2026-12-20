# Knook Hub site (hommelyhub.com)

`knookhub/` is the whole static site that replaces Homzy at hommelyhub.com
(Netlify project dapper-cucurucho-70537e). It is not part of the hommely.co
build: hommely.co publishes only `site/`.

- Spanish pages at `/`, English pages under `/en/`.
- Forms keep the Netlify names `service-request` and `pro-application`, so new
  requests land in the same form inbox Homzy used.
- Mascots (Nook, Pip, Flit, Spark) come from the "Homfetti mascot options" design.

Rebuild after editing the copy:

    python3 scripts/knookhub/build_knook.py knookhub
    python3 scripts/knookhub/icons.py knookhub   # needs: pip install cairosvg

Deploy: in Netlify, open dapper-cucurucho-70537e > Deploys and drag the
`knookhub` folder onto the deploy area (that publishes it), or link the project
to this repo with base directory `knookhub`.
