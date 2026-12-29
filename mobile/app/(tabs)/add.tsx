import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";

import { ProposalForm } from "../../src/components/ProposalForm";
import { SignInPrompt } from "../../src/components/SignInPrompt";
import { places } from "../../src/services/places";
import { useAuth } from "../../src/store/auth";

export default function AddPlace() {
  const { signedIn } = useAuth();
  const queryClient = useQueryClient();
  const [formKey, setFormKey] = useState(0);

  if (!signedIn) {
    return (
      <SignInPrompt
        title="Comparte un lugar"
        text="Para agregar lugares necesitas una cuenta. Explorar es libre."
      />
    );
  }
  return (
    <ProposalForm
      key={formKey}
      submitLabel="Enviar a revisión"
      onSubmit={async (input) => {
        const proposal = await places.propose(input);
        queryClient.setQueryData(["mine", "proposal", proposal.id], proposal);
        queryClient.invalidateQueries({ queryKey: ["mine", "proposals"] });
        setFormKey(formKey + 1);
        router.push({ pathname: "/proposal/[id]", params: { id: proposal.id } });
      }}
    />
  );
}
