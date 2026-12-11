export type ConnectorProfileLike = {
  id?: string;
  _id?: string;
  fullName?: string;
  name?: string;
  email?: string;
  mobileMoneyNumber?: string;
  mobileMoneyNetwork?: string;
};

export function getConnectorSetupRoute(profile?: ConnectorProfileLike | null): "/setup" | "/dashboard" {
  const phone = String(profile?.mobileMoneyNumber || "").trim();
  const network = String(profile?.mobileMoneyNetwork || "").trim();
  return phone && network ? "/dashboard" : "/setup";
}

export function saveConnectorSession(profile: ConnectorProfileLike, token: string) {
  const connectorId = String(profile.id || profile._id || "");
  if (!token || !connectorId) return false;

  const name = String(profile.fullName || profile.name || "Koombo Connector");
  const email = String(profile.email || "");
  window.localStorage.setItem("connector_token", token);
  window.localStorage.setItem("connector_id", connectorId);
  window.localStorage.setItem("koombo_connector_session", JSON.stringify({
    name,
    email,
    connectorId,
    mobileMoneyNumber: String(profile.mobileMoneyNumber || ""),
    mobileMoneyNetwork: String(profile.mobileMoneyNetwork || ""),
  }));
  return true;
}
