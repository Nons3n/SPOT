import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useState } from "react";

import { FormScreen } from "../src/components/FormScreen";
import { Button, ErrorState, ErrorText, Field, Loading } from "../src/components/ui";
import { useForm } from "../src/hooks/useForm";
import { accounts } from "../src/services/accounts";
import type { Me } from "../src/types";

export default function EditProfile() {
  const me = useQuery({ queryKey: ["mine", "account"], queryFn: accounts.me });
  if (me.isPending) return <Loading />;
  if (me.isError) return <ErrorState message={me.error.message} onRetry={me.refetch} />;
  return <ProfileForm me={me.data} />;
}

function ProfileForm({ me }: { me: Me }) {
  const queryClient = useQueryClient();
  const { errors, sending, submit } = useForm();
  const [name, setName] = useState(me.display_name);
  const [bio, setBio] = useState(me.bio);

  const save = () =>
    submit(["display_name", "bio"], async () => {
      const updated = await accounts.updateMe({ display_name: name.trim(), bio });
      queryClient.setQueryData(["mine", "account"], updated);
      router.back();
    });

  return (
    <FormScreen>
      <Field
        label="Nombre visible"
        value={name}
        onChangeText={setName}
        maxLength={80}
        error={errors.display_name}
      />
      <Field
        label="Descripción"
        value={bio}
        onChangeText={setBio}
        multiline
        maxLength={300}
        error={errors.bio}
      />
      {errors.form ? <ErrorText>{errors.form}</ErrorText> : null}
      <Button title="Guardar" onPress={save} loading={sending} />
    </FormScreen>
  );
}
