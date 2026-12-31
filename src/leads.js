// Configure only when the corresponding server service exists.
export const endpoints = { leads: "", stockists: "", whatsapp: "" };
export async function capture(data) {
  const lead = {
    ...data,
    createdAt: new Date().toISOString(),
    source: location.hash || "#home",
    status: "new",
  };
  if (!endpoints.leads) {
    const key = "firstFoods.leads";
    localStorage.setItem(
      key,
      JSON.stringify([lead, ...JSON.parse(localStorage.getItem(key) || "[]")]),
    );
    return "Demo enquiry saved on this device.";
  }
  const response = await fetch(endpoints.leads, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(lead),
  });
  if (!response.ok) throw Error();
  return "Thank you. Your enquiry has been received.";
}
