function unavailable() {
  return Response.json(
    { error: "Placement Hub's API is not configured. Please contact the site administrator." },
    { status: 503, headers: { "Cache-Control": "no-store" } }
  );
}

export {
  unavailable as GET,
  unavailable as POST,
  unavailable as PUT,
  unavailable as PATCH,
  unavailable as DELETE,
  unavailable as OPTIONS,
};
